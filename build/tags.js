// What kind of card a pocket holds: gold, full art, Tag Team, 1st Edition, Supporter… Each tag has a page of its own and works as a filter.
// is(): p is a pocket's card as catalog.js knows it:
//   { base, titles, delta, rarity, kind, types, no, of, group, d, forms, pokemon, pid, finish, version, printing, variant }. finish: the lists in site/finish.json

const past = p => p.of && +p.no > +p.of;
const title = pattern => p => p.titles.some(t => pattern.test(t));
const rarity = pattern => p => pattern.test(p.rarity);
const base = pattern => p => p.pokemon && pattern.test(p.base);
const type = name => p => p.pokemon && p.types.includes(name);
const kind = (...names) => p => names.includes(p.kind);
const label = pattern => p => pattern.test(p.variant);
const form = pattern => p => p.forms.some(f => pattern.test(f));

const GOLD_STAR = p => p.pokemon && / Star$/.test(p.base) && !/Prism/.test(p.base); // 2004 to 2007, a reprint, and Greninja in 2021
const RAINBOW = p => p.finish.rainbow.has(p.pid) || /^Rainbow/.test(p.rarity);
const ALT = title(/^(\d+ )?Alternat(e|ive)( Full)? Art/i);
// Promos numbered 115a or 152b have another picture than card 115 or 152. The two halves of Aquapolis' 74a and 74b (2003) are something else.
const LETTERED = p => /\d[AB]$/.test(p.no) && p.d >= 201600;
// Trainers with a picture that covers the card, which the title doesn't always say.
const FULL_TRAINER = p => p.kind === 'Supporter' && ((p.rarity === 'Ultra Rare' && p.d >= 201104) || /Shiny Vault/.test(p.group));

// What the title says about a promo's plain print. Its staff version has the same stamp.
const PLAIN = pattern => p => (p.version.pid === p.pid || /^Staff\b/.test(p.variant)) && title(pattern)(p);
const WORLDS = /^(Tropical (Wind|Tidal Wave|Beach)|Champions Festival|Paradise Resort|Victory Cup)$/;

// [address, name, group, other words people search for, test]
const LIST = [
  // Rare looks
  ['gold', 'Gold cards', 'rare', 'golden hyper rare', p => p.finish.gold.has(p.pid) || /Hyper Rare/.test(p.rarity)],
  ['gold-star', 'Gold Stars', 'rare', 'goldstar star', GOLD_STAR],
  ['illustration-rare', 'Illustration rares', 'rare', 'ir art rare', rarity(/^Illustration Rare$/)],
  ['special-illustration-rare', 'Special illustration rares', 'rare', 'sir specialist special art rare', rarity(/^Special Illustration Rare$/)],
  ['full-art', 'Full arts', 'rare', 'fullart fa', p => title(/Full Art/i)(p) || ALT(p) || FULL_TRAINER(p) || p.finish.full?.has(p.pid) || p.finish.alt?.has(p.pid) || /Gallery/.test(p.group) || RAINBOW(p) || /Illustration Rare|^(Shiny Ultra|Mega Attack|Black White|RGB) Rare$/.test(p.rarity) || (p.pokemon && p.rarity === 'Futuristic Rare') || (p.rarity === 'Ultra Rare' && p.d >= 202303)],
  ['alt-art', 'Alternate arts', 'rare', 'alternate alternative altart', p => ALT(p) || LETTERED(p) || !!p.finish.alt?.has(p.pid)],
  ['rainbow', 'Rainbow rares', 'rare', 'rainbow secret', RAINBOW],
  ['secret-rare', 'Secret rares', 'rare', 'secret', p => p.rarity === 'Secret Rare' || past(p) || title(/^(\d+ )?Secret/i)(p)],
  ['ultra-rare', 'Ultra rares', 'rare', 'ur', rarity(/^Ultra Rare$/)],
  ['double-rare', 'Double rares', 'rare', 'rr', rarity(/^Double Rare$/)],
  ['shiny', 'Shiny Pokémon', 'rare', 'shinies', p => p.pokemon && (/^Shiny/.test(p.rarity) || GOLD_STAR(p) || /^Shining /.test(p.base) || title(/^Shiny\b/)(p) || p.finish.shiny?.has(p.pid) || /Shiny Vault/.test(p.group) || /^SL\d/.test(p.no) || /^Radiant /.test(p.base))],
  ['shining', 'Shining Pokémon', 'rare', '', base(/^Shining /)],
  ['prism-star', 'Prism Stars', 'rare', 'prism', p => /Prism Star/.test(p.base) || p.rarity === 'Prism Rare'],
  ['ace-spec', 'ACE SPEC', 'rare', 'acespec', p => /^(ACE SPEC Rare|Rare Ace)$/.test(p.rarity)],
  ['radiant', 'Radiant Pokémon', 'rare', '', base(/^Radiant /)],
  ['amazing', 'Amazing rares', 'rare', '', rarity(/^Amazing Rare$/)],
  ['gallery', 'Trainer and Galarian Gallery', 'rare', 'tg gg character', p => /Trainer Gallery|Galarian Gallery/.test(p.group)],
  ['classic-collection', 'Classic Collection reprints', 'rare', 'reprint anniversary', p => /Classic Collection/.test(p.group)],
  ['metal-card', 'Real metal cards', 'rare', 'metal steel solid', p => p.finish.metal.has(p.version.pid)],

  // Rules on the card
  ['ex', 'Pokémon ex', 'rules', '', p => p.pokemon && / ex$/.test(p.base)],
  ['ex-old', 'Pokémon-EX', 'rules', 'ex', p => p.pokemon && / EX$/.test(p.base)],
  ['gx', 'Pokémon-GX', 'rules', '', base(/ GX$/)],
  ['tag-team', 'Tag Team', 'rules', 'tagteam duo', p => (p.pokemon && / & .* GX$/.test(p.base)) || (p.kind === 'Supporter' && / & /.test(p.base) && p.d >= 201911 && p.d <= 201912)],
  ['v', 'Pokémon V', 'rules', '', base(/ V$/)],
  ['vmax', 'VMAX', 'rules', 'dynamax gigantamax', base(/ VMAX$/)],
  ['vstar', 'VSTAR', 'rules', '', base(/ VSTAR$/)],
  ['v-union', 'V-UNION', 'rules', 'vunion union', p => p.pokemon && /V-?UNION/i.test(p.base)],
  ['mega', 'Mega Evolution', 'rules', 'mega m', p => p.pokemon && p.forms.some(f => /^Mega/.test(f))],
  ['break', 'BREAK', 'rules', '', base(/ BREAK$/)],
  ['lv-x', 'LV.X', 'rules', 'lvx level x lv', p => p.pokemon && / LV\.?X$/i.test(p.base)],
  ['prime', 'Prime', 'rules', '', p => p.pokemon && title(/^Prime$/)(p)],
  ['legend', 'LEGEND', 'rules', 'legends', p => p.pokemon && /\bLegend\b/i.test(p.base)],
  ['delta-species', 'Delta Species', 'rules', 'delta δ', p => !!p.delta],
  ['team-plasma', 'Team Plasma', 'rules', 'plasma', title(/^Team Plasma$/)],
  ['dark', 'Dark Pokémon', 'rules', 'dark', base(/^Dark /)],
  ['light', 'Light Pokémon', 'rules', 'light', base(/^Light /)],
  ['team-rocket', "Team Rocket's Pokémon", 'rules', 'rocket rockets', base(/^(Team )?Rocket's /)],
  ['owned', "Trainers' Pokémon", 'rules', 'owner gym leader brock misty', p => p.pokemon && /^\S+(?: \S+)?'s /.test(p.base)],
  ['alolan', 'Alolan forms', 'rules', 'alola', form(/^Alolan$/)],
  ['galarian', 'Galarian forms', 'rules', 'galar', form(/^Galarian$/)],
  ['hisuian', 'Hisuian forms', 'rules', 'hisui', form(/^Hisuian$/)],
  ['paldean', 'Paldean forms', 'rules', 'paldea', form(/^Paldean$/)],

  // Printings and stamps
  ['holo', 'Holos', 'print', 'holofoil holographic foil shiny', p => /Holofoil/.test(p.printing) && !/Reverse/.test(p.printing)],
  ['reverse-holo', 'Reverse holos', 'print', 'reverse', p => p.printing === 'Reverse Holofoil' || /reverse/i.test(p.variant)],
  ['first-edition', '1st Edition', 'print', 'first edition', p => /^1st/.test(p.printing)],
  ['shadowless', 'Shadowless', 'print', '', p => /Shadowless/.test(p.version.group)],
  ['poke-ball-pattern', 'Poké Ball pattern', 'print', 'pokeball', label(/Poké Ball pattern/)],
  ['master-ball-pattern', 'Master Ball pattern', 'print', 'masterball', label(/Master Ball pattern/)],
  ['ball-pattern', 'All ball patterns', 'print', 'balls dusk love friend quick', label(/ Ball pattern/)],
  ['energy-pattern', 'Energy symbol pattern', 'print', '', label(/Energy Symbol/i)],
  ['cosmos', 'Cosmos holos', 'print', 'cosmo galaxy', p => /Cosmos/i.test(p.variant) || PLAIN(/^Cosmos? Holo$/i)(p)],
  ['cracked-ice', 'Cracked ice holos', 'print', 'ice', label(/Cracked Ice/i)],
  ['promo', 'Promos', 'print', 'black star promotional', p => p.rarity === 'Promo' || p.version.rarity === 'Promo'],
  ['stamped', 'Stamped cards', 'print', 'stamp', p => /stamp|staff|prerelease(?! kit)|winner|champion|place|finalist|league|\btop \d/i.test(p.variant)],
  ['prerelease', 'Prerelease', 'print', 'pre release', p => /Prerelease(?! kit)/i.test(p.variant) || PLAIN(/Prerelease/i)(p)],
  ['staff', 'Staff cards', 'print', '', label(/\bStaff\b/i)],
  ['play-pokemon', 'Play! Pokémon stamp', 'print', 'prize pack', label(/Play! Pokémon/)],
  // Prizes for winners, and what staff got for working at an event. Hard to come by, so binders leave them out unless someone wants them.
  ['prize', 'Prize and staff cards', 'print', 'trophy trophies award champion winner staff', p => /\b(Staff|Winner|Champion(?!['’])|Championships?|(Semi|Quarter)?finalist|Top \d+)\b/i.test(p.variant) || /^(No\. ?\d Trainer|Victory (Medal|Cup))$/.test(p.base) || /Player Placement/.test(p.version.group)],
  ['championship', 'Tournament cards', 'print', 'worlds regional national championships league winner', p => /League & Championship|Player Placement/.test(p.version.group) || WORLDS.test(p.base)],
  ['mcdonalds', "McDonald's cards", 'print', 'mcdonald happy meal', p => /McDonald/.test(p.version.group)],
  ['halloween', 'Trick or Trade', 'print', 'halloween pumpkin', p => /Trick or Trade/.test(p.version.group)],

  // Pokémon types
  ...['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Fairy', 'Dragon', 'Colorless']
    .map(t => [`${t.toLowerCase()}-type`, `${t} Pokémon`, 'type', { Lightning: 'electric type', Darkness: 'dark type', Metal: 'steel type', Colorless: 'normal type' }[t] ?? 'type', type(t)]),

  // Trainers and Energies
  ['supporter', 'Supporters', 'trainer', 'trainer', kind('Supporter')],
  ['item', 'Items', 'trainer', 'trainer', kind('Item')],
  ['stadium', 'Stadiums', 'trainer', 'trainer', kind('Stadium')],
  ['tool', 'Pokémon Tools', 'trainer', 'trainer', kind('Tool')],
  ['trainer', 'All Trainer cards', 'trainer', 'trainers', kind('Trainer', 'Supporter', 'Item', 'Stadium', 'Tool', 'Technical Machine')],
  ['basic-energy', 'Basic Energies', 'trainer', 'energy', kind('Basic Energy')],
  ['special-energy', 'Special Energies', 'trainer', 'energy', kind('Special Energy')],

  // Ordinary rarities
  ['holo-rare', 'Holo rares', 'plain', '', rarity(/^Holo Rare$/)],
  ['rare', 'Rares', 'plain', '', rarity(/^Rare$/)],
  ['uncommon', 'Uncommons', 'plain', '', rarity(/^Uncommon$/)],
  ['common', 'Commons', 'plain', '', rarity(/^Common$/)],
];

export const TAGS = LIST.map(([slug, name, group, words]) => ({ slug, name, group, words }));

// The rarities there were when this list was made. One that comes later gets a page of its own among the rare looks, once a few cards have it.
const RARITIES = new Set(['Common', 'Uncommon', 'Rare', 'Holo Rare', 'Double Rare', 'Ultra Rare', 'Secret Rare', 'Illustration Rare', 'Special Illustration Rare', 'Hyper Rare', 'Mega Hyper Rare', 'Mega Attack Rare', 'Pikachu Rare', 'Futuristic Rare', 'RGB Rare', 'Black White Rare',
  'ACE SPEC Rare', 'Rare Ace', 'Rare BREAK', 'Shiny Rare', 'Shiny Ultra Rare', 'Shiny Holo Rare', 'Radiant Rare', 'Amazing Rare', 'Rainbow Rare', 'Prism Rare', 'Classic Collection', 'Promo', 'Code Card', 'Unconfirmed', 'None']);
export function addRarities(groups) {
  const cards = Map.groupBy(groups.flatMap(g => g.products).filter(p => p.ext.Number && p.ext.Rarity && !RARITIES.has(p.ext.Rarity)), p => p.ext.Rarity);
  for (const [name, { length }] of cards) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (length < 3 || !slug || LIST.some(t => t[0] === slug)) continue;
    const plural = / Rare$/.test(name) ? name.replace(/ Rare$/, ' rares') : `${name} cards`, at = LIST.findIndex(t => t[2] === 'rules');
    LIST.splice(at, 0, [slug, plural, 'rare', '', p => p.rarity === name]);
    TAGS.splice(at, 0, { slug, name: plural, group: 'rare', words: '' });
  }
}
export const tagsOf = p => LIST.filter(([, , , , is]) => is(p)).map(([slug]) => slug);
// The looks a card shares with its reprint, although the reprint's title and rarity don't say so.
export const LOOKS = ['full-art', 'alt-art', 'amazing'];
export const inOrder = tags => LIST.map(([slug]) => slug).filter(t => tags.includes(t));

// TCGplayer writes card types in many ways: "Trainer - Item", "Trainer — Item", "Pokemon Tool", "Dark", "Lighnting", "Fighting/Darkness".
const ENERGY = { Dark: 'Darkness', Electric: 'Lightning', Lighnting: 'Lightning', Normal: 'Colorless' };
const TYPES = /Fire|Water|Grass|Lightning|Lighnting|Electric|Psychic|Fighting|Darkness|Dark|Metal|Fairy|Dragon|Colorless|Normal/g;
const BASIC = /^(Basic )?(Fire|Water|Grass|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/;
export function readType(text, title = '') {
  const kind = /Technical Machine|^TM$|Secret Machine/.test(text) ? 'Technical Machine' : /Tool/.test(text) ? 'Tool' : /Support/.test(text) ? 'Supporter' : /Stadium/.test(text) ? 'Stadium' : /Item/.test(text) ? 'Item'
    : /^Trainer/.test(text) ? 'Trainer' : /^Basic .*Energy$/i.test(text) ? 'Basic Energy' : /^Special .*Energy$/.test(text) ? 'Special Energy' : /Energy/.test(text) ? (BASIC.test(title) ? 'Basic Energy' : 'Special Energy') : TYPES.test(text) ? 'Pokémon' : '';
  TYPES.lastIndex = 0;
  return { kind, types: kind === 'Pokémon' ? [...new Set((text.match(TYPES) ?? []).map(t => ENERGY[t] ?? t))] : [] };
}

export const ERAS = [
  [0, 'Original series', 'wizards wotc vintage'], [200306, 'EX', 'ruby sapphire'], [200705, 'Diamond & Pearl', 'platinum dp'], [201002, 'HeartGold SoulSilver', 'hgss'],
  [201104, 'Black & White', 'bw'], [201312, 'XY', 'kalos'], [201612, 'Sun & Moon', 'sm alola'], [201912, 'Sword & Shield', 'swsh galar'], [202303, 'Scarlet & Violet', 'sv paldea'], [202509, 'Mega Evolution', 'me'],
].map(([from, name, words]) => ({ from, name, words, slug: name.toLowerCase().replace(/[^a-z]+/g, '-') }));
export const eraOf = d => ERAS.findLast(e => e.from <= d);
