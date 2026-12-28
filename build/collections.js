// Binders that are neither a set, a Pokémon nor a kind of card, but that people collect and search for: whole series, groups of Pokémon, promo runs, themes.
// What a rule can tell is here, so new sets fill these by themselves. What needs a list is in site/collections.json.
import fs from 'node:fs';
import path from 'node:path';

const LISTS = path.join(import.meta.dirname, '../site/collections.json');

// "TG12/TG30" → ["TG", 12]: plain numbers first, then each lettered run, as in shelves.js.
const place = no => { const m = (no ?? '').match(/^([A-Z-]*?) ?(\d+)/i); return m ? [m[1].toUpperCase(), +m[2]] : ['~', 0]; };
const home = c => parseInt(c.grp);
// Oldest first. Two sets of the same month come one after the other.
const byDate = (a, b) => { const [x, m] = place(a.no), [y, n] = place(b.no); return a.d - b.d || home(a) - home(b) || x.localeCompare(y) || m - n || a.name.localeCompare(b.name) || a.vo - b.vo || String(a.pid).localeCompare(String(b.pid), 'en', { numeric: true }); };
const has = (...tags) => c => tags.every(t => c.tags.includes(t));
const main = c => +c.grp.split('-').at(-1);
const titleOf = c => { const no = c.no?.split('/')[0]; return no && c.name.endsWith(` ${no}`) ? c.name.slice(0, -no.length - 1) : c.name; };
const no = c => +(c.no ?? '').split('/')[0].replace(/\D/g, '') || 0;

const E = 'Eras and series', S = 'Subsets', K = 'Sought-after cards', P = 'Promos and events', T = 'In the picture', O = 'One of every Pokémon';
export const GROUPS = [E, S, K, 'Groups of Pokémon', 'Legendary Pokémon', O, T, P];

// TCGplayer's numbers for its sets
const CELEBRATION_30 = 24722, EXPEDITION = 1375, AQUAPOLIS = 1397, SKYRIDGE = 1372, COSMIC_ECLIPSE = 2534, CHARACTERS = new Set([3020, 3068, 3172, 17674]);
// From Team Rocket Returns to Power Keepers, every reverse holo has the set's logo in the picture.
const LOGO = new Set([1428, 1404, 1410, 1398, 1429, 1378, 1379, 1395, 1411, 1383]);

// [address, name, group, other words people search for, what's in it, test]
const RULES = [
  ['radiant-collection', 'Radiant Collection', S, 'rc generations legendary treasures', 'The two small sets of bright, playful pictures inside Legendary Treasures and Generations.', c => c.gid === 1465 || c.gid === 1729],
  ['hidden-fates-shiny-vault', 'Hidden Fates Shiny Vault', S, 'sv shiny vault hif sma', 'The 94 Shiny Vault cards of Hidden Fates, numbered SV1 to SV94.', c => c.gid === 2594],
  ['shining-fates-shiny-vault', 'Shining Fates Shiny Vault', S, 'sv shiny vault shf', 'The 122 Shiny Vault cards of Shining Fates, numbered SV001 to SV122.', c => c.gid === 2781],
  ['30th-celebration-pikachu', '30th Celebration Pikachu', S, '30 pikachu thirty pikachus 30th anniversary one in every pack pikachu rare 2026', 'Thirty Pikachu by thirty artists, numbered 23 to 52. Every 30th Celebration pack has one of them.', c => c.gid === CELEBRATION_30 && c.type === 'Pikachu Rare'],
  ['baby-shinies', 'Baby shinies', S, 'baby shiny shiny vault rare paldean fates', 'Shiny Pokémon without V, GX or ex, from Hidden Fates, Shining Fates, Paldean Fates and later.', c => c.sp.length > 0 && c.d >= 201908 && (/^Shiny (Holo )?Rare$/.test(c.type) || c.gid === 2594 || c.gid === 2781) && !/ (GX|V|VMAX|ex)$/.test(titleOf(c))],

  ['crystal-pokemon', 'Crystal Pokémon', K, 'crystal type crystals secret rare aquapolis skyridge colorless', 'The nine secret rares of Aquapolis and Skyridge, from Lugia to Charizard.', c => (c.gid === AQUAPOLIS || c.gid === SKYRIDGE) && c.sp.length > 0 && +c.no.split('/')[0] > +c.no.split('/')[1]],
  ['wotc-holos', 'Wizards of the Coast holos', K, 'wotc holo rares vintage holographic wizards of the coast', 'Every holo rare from Base Set to Skyridge, 1999 to 2003, in every version.', (c, x) => x.wizards.has(c.id) && c.type === 'Holo Rare' && !has('reverse-holo')(c)],
  ['ex-series-pokemon-ex', 'Pokémon-ex from the EX series', K, 'old ex vintage ex era original ex ruby sapphire 2003 2007', 'The first Pokémon-ex, 2003 to 2007, written with a small “ex”.', c => has('ex')(c) && c.d < 200801],
  ['ex-series-stamped-holos', 'Reverse holos with the set’s logo', K, 'ex era stamped reverse holo logo stamp ex series', 'From EX Team Rocket Returns to EX Power Keepers, reverse holos have the set’s logo stamped on the picture.', c => LOGO.has(c.gid) && c.id.endsWith('-r')],
  ['pokemon-sp', 'Pokémon SP', K, 'platinum sp team galactic gym leader elite four champion frontier brain g gl e4 fb', 'Pokémon of Team Galactic, Gym Leaders, the Elite Four, Champions and Frontier Brains, mostly from 2009.', c => c.sp.length > 0 && !c.sp.includes(201) && / (G|GL|E4|C|FB)( LV\.X)?$/.test(titleOf(c))],
  ['tera-pokemon', 'Tera Pokémon', K, 'tera terastal terastallized stellar crystal crown', 'Pokémon ex with a crystal crown: the Tera Pokémon of Scarlet & Violet.', (c, x) => x.tera.has(c.grp)],
  ['full-art-supporters', 'Full art Supporters', K, 'waifu fa trainers full art trainer characters female male supporter', 'Trainers whose picture fills the whole card.', has('supporter', 'full-art')],
  ['secret-energies', 'Gold and secret Energies', K, 'golden energy cards secret rare hyper rare textured', 'Energy cards numbered beyond the set, most of them gold, plus the full art ones from Crown Zenith.', c => (has('basic-energy')(c) || has('special-energy')(c)) && ['gold', 'secret-rare', 'full-art', 'rainbow'].some(t => c.tags.includes(t))],
  ['professors', 'Professors', K, 'professor oak elm birch rowan juniper sycamore kukui magnolia sada turo', 'Professor Oak and every professor since.', c => c.tags.includes('trainer') && /\bProf(essor|\.) \p{Lu}|^Professor's Research/u.test(c.name)],

  ['surfing-and-flying-pikachu', 'Surfing and flying Pikachu', T, 'surfing pikachu flying pikachu surf balloon balloons', 'Pikachu on a surfboard and Pikachu under its balloons, from the old promos to VMAX.', c => /^(Surfing|Flying) Pikachu\b/.test(c.name)],

  ['holiday-calendar', 'Holiday Calendar cards', P, 'advent calendar snowflake stamp christmas holiday countdown', 'Cards from the Holiday Calendars and the older Countdown Calendar, each with its own stamp.', c => /Holiday Calendar|Countdown Calendar/.test(c.variant)],
  ['pokemon-center', 'Pokémon Center stamps', P, 'pokemon center exclusive etb elite trainer box stamp pc', 'Cards you could only get from the Pokémon Center, with its stamp.', c => /Pokémon Center/.test(c.variant)],
  ['gamestop-and-eb-games', 'GameStop and EB Games stamps', P, 'game stop eb games exclusive stamp store promo', 'Stamped cards from GameStop and EB Games, most of them given out with a new set.', c => /GameStop|EB Games/.test(c.variant)],
  ['shop-promos', 'Shop and cereal promos', P, 'toys r us build a bear workshop best buy target costco general mills cereal library 7-eleven burger king exclusive giveaway', 'Given away by Toys R Us, Build-A-Bear, Best Buy, Target, Costco, libraries and cereal boxes.', c => /Toys R Us|Build-A-Bear|Best Buy|Target|Costco|General Mills|7-Eleven|Library|Burger King|Store (exclusive|promo)/.test(c.variant)],
  ['convention-promos', 'Convention promos', P, 'san diego comic con sdcc gen con e3 origins wizard world game fair magazine', 'Handed out at Comic-Con, Gen Con, E3 and other fairs, or with a magazine.', c => /Comic-Con|Gen Con|E3|Origins|Games Expo|Wizard World|Rocks America|Scrye|InQuest/.test(c.variant)],
  ['world-championships', 'World Championships cards', P, 'worlds tropical beach tropical wind tidal wave champions festival paradise resort trophy staff', 'The card each World Championships gave its players since 2004, from Tropical Wind to Paradise Resort.', c => /^(Tropical (Wind|Tidal Wave|Beach)|Champions Festival|Paradise Resort)\b/.test(c.name)],
];

// Whole sets side by side: [address, name, group, words, what's in it, test on a set]
const RUNS = [
  ['wizards-of-the-coast-era', 'Wizards of the Coast era', E, 'wotc vintage wizard wizards 1999 2003 old original', 'The sets and promos of Wizards of the Coast, from Base Set in 1999 to Skyridge in 2003.', s => !s.mixed && s.era === 'original-series'],
  ['black-star-promos', 'Black Star Promos', P, 'black star promo promos swsh sm xy bw hgss dp svp mep nintendo wizards', 'The numbered promos of every era, from Wizards of the Coast in 1999 to today.', s => !s.mixed && / Promos$/.test(s.name) && !/McDonald|Burger King|Countdown|Kids WB|Pikachu World|Best of/.test(s.name)],
  ['pop-series', 'POP Series', P, 'organized play pokemon pop series 1 2 3 4 5 6 7 8 9', 'All nine small sets from Pokémon Organized Play, 2004 to 2009.', s => /^POP Series/.test(s.name)],
  ['trainer-kits', 'Trainer Kits', P, 'trainer kit half deck starter', 'The two small decks in every Trainer Kit, from Latias & Latios to Alolan Ninetales.', s => /Trainer Kit/.test(s.name)],
];
// Sets that don't count for a Pokémon's first card: promos, decks and little sets from outside the shops' booster packs.
const ASIDE = /Promo|Trainer Kit|POP Series|Southern Islands|Energies|Sample|Battle Stadium|First Battle|Rumble|Classic Collection/;
const REGIONS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'];
// The generations after those, with what PokéAPI says about them (species.js): [{ gen, slug, name, of }]
const newRegions = species => [...new Set(species.filter(s => s.gen > REGIONS.length).map(s => s.gen))].sort((a, b) => a - b).map(gen => {
  const region = species.find(s => s.gen === gen && s.region)?.region;
  return { gen, slug: region?.toLowerCase().replace(/[^a-z]+/g, '-') ?? `generation-${gen}`, name: region ?? `Generation ${gen}`, of: region ?? `generation ${gen}` };
});
// Every generation begins with its starters, three times three. (Unova's had Victini before them.)
const newStarters = species => newRegions(species).flatMap(({ gen, slug, name }) => {
  const lines = [...Map.groupBy(species.filter(s => s.gen === gen).sort((a, b) => a.id - b.id).slice(0, 10), s => s.line).values()].filter(l => l.length === 3);
  return lines.length !== 3 ? [] : [{ slug: `${slug}-starters`, name: `${name} starters`, group: 'Groups of Pokémon', words: `starter pokemon first partner gen ${gen} generation ${gen}`, about: `${lines[0][0].name}, ${lines[1][0].name} and ${lines[2][0].name} with everything they evolve into.`, pokemon: lines.flat().map(s => s.slug) }];
});
// Lists that new Pokémon join by what PokéAPI calls them.
const RANKS = { 'legendary-pokemon': 'legendary', 'mythical-pokemon': 'mythical', 'baby-pokemon': 'baby' };

// The first card of each Pokémon, with all its versions: the earliest set, then the lowest number. A card it has to itself comes before one it shares.
function firstCards(pockets, sets) {
  const usual = new Set(sets.filter(s => !s.mixed && !ASIDE.test(s.name)).flatMap(s => s.cards.map(c => c.id))), best = new Map();
  const rank = c => [usual.has(c.id) && !c.stamp ? 0 : 1, c.sp.length > 1 ? 1 : 0, c.d, home(c), ...place(c.no)];
  const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
  for (const c of pockets) for (const id of c.sp) { const r = rank(c); if (!best.has(id) || less(r, best.get(id).r)) best.set(id, { r, grp: c.grp }); }
  const versions = Map.groupBy(pockets, c => c.grp);
  return new Map([...best].map(([id, { grp }]) => [id, versions.get(grp).sort((a, b) => a.vo - b.vo)]));
}

// → [{ slug, name, group, words, about, cards }], in the order of GROUPS.
// pockets: from catalog.js. species: site/species.json. sets: from buildSets. facts: from factFiles, for what only the card's text says (Tera); without them those are left out.
export function buildCollections({ pockets, species, sets, facts = {}, lists = JSON.parse(fs.readFileSync(LISTS, 'utf8')) }) {
  const slugs = new Map(species.map(s => [s.slug, s.id])), out = [];
  const add = (slug, name, group, words, about, cards) => { if (new Set(cards.map(c => c.grp)).size > 1) out.push({ slug, name, group, words, about, cards }); };
  const run = list => { const seen = new Set(); return list.flatMap(s => s.cards).filter(c => !seen.has(c.id) && seen.add(c.id)); };

  for (const [slug, name, group, words, about, is] of RUNS) add(slug, name, group, words, about, run(sets.filter(is)));
  for (const s of lists.series) { const ids = new Set(s.groups); add(s.slug, s.name, s.group, s.words, s.about, run(sets.filter(x => x.groups.some(g => ids.has(g))))); }

  const x = {
    // By card: Base Set's Machamp is listed in another group.
    wizards: new Set(sets.filter(s => !s.mixed && s.era === 'original-series').flatMap(s => s.cards.map(c => c.id))),
    tera: new Set(pockets.filter(c => facts[c.gid]?.[c.pid]?.sub?.includes('Tera')).map(c => c.grp)),
  };
  for (const [slug, name, group, words, about, is] of RULES) add(slug, name, group, words, about, pockets.filter(c => is(c, x)).sort(byDate));

  for (const l of lists.pokemon.flatMap(l => l.slug === 'paldea-starters' ? [l, ...newStarters(species)] : [l])) { const forms = new Set(l.pokemon.filter(s => s.includes(':')).map(s => { const [slug, form] = s.split(':'); return `${slugs.get(slug)}:${form}`; })), ids = new Set([...l.pokemon.filter(s => !s.includes(':')).map(s => slugs.get(s)), ...species.filter(s => s.rank && s.rank === RANKS[l.slug]).map(s => s.id)]); add(l.slug, l.name, l.group, l.words, l.about, pockets.filter(c => c.sp.some((id, i) => ids.has(id) || forms.has(`${id}:${c.forms?.[i]}`))).sort(byDate)); }
  for (const l of lists.cards.filter(c => !c.draft)) {
    const ids = new Set(Object.keys(l.cards).map(Number));
    // Character cards go on: the numbers TG1 to TG23 of a Trainer Gallery that show a Pokémon, and Trainers' Pokémon as illustration rares, full arts and gold cards since Journey Together (2025).
    const also = l.slug === 'pokemon-with-trainers' ? c => c.sp.length > 0 && ((CHARACTERS.has(c.gid) && no(c) <= 23) || (c.gid === COSMIC_ECLIPSE && no(c) >= 237 && no(c) <= 248)
      || (c.tags.includes('owned') && (c.tags.includes('illustration-rare') || c.tags.includes('special-illustration-rare') || (c.d >= 202503 && (c.tags.includes('full-art') || c.tags.includes('gold')))))) : () => false;
    const grps = new Set(pockets.filter(c => ids.has(main(c)) || also(c)).map(c => c.grp));
    add(l.slug, l.name, l.group, l.words, l.about, pockets.filter(c => grps.has(c.grp)).sort(byDate));
  }

  // One pocket for each Pokémon, so only one version of its first card: the ordinary one of most print runs comes first in the list.
  const first = firstCards(pockets, sets), plainest = list => list.length ? [list.reduce((a, c) => c.vo < a.vo ? c : a)] : [], dex = gen => species.filter(s => !gen || s.gen === gen).sort((a, b) => a.id - b.id).flatMap(s => plainest(first.get(s.id) ?? []));
  add('first-cards', 'First card of every Pokémon', O, 'living dex pokedex national dex one of each complete 1025 first appearance', 'The first card of every Pokémon in a regular set, in Pokédex order. If you have another card of one, it takes the place.', [...new Set(dex())]);
  REGIONS.forEach((region, i) => add(`first-cards-${region.toLowerCase()}`, `${region} Pokédex`, O, `living dex gen ${i + 1} generation ${i + 1} first cards one of each${i ? '' : ' original 151'}`, `The first card of every ${region} Pokémon in a regular set, in Pokédex order. If you have another card of one, it takes the place.`, [...new Set(dex(i + 1))]));
  for (const { gen, slug, name, of } of newRegions(species)) add(`first-cards-${slug}`, `${name} Pokédex`, O, `living dex gen ${gen} generation ${gen} first cards one of each`, `The first card of every Pokémon from ${of} in a regular set, in Pokédex order. If you have another card of one, it takes the place.`, [...new Set(dex(gen))]);

  return out.sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group));
}
