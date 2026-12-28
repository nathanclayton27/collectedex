// Every kind of foil Pokémon cards have, one row each, from the top: the first row that fits a card decides its pattern (foilart.js draws them).
// What the foil of a kind looks like, where it is and how we know (photos, scans, labels of grading companies, or nobody has shown one yet): site/foils.json, under the same name.
// A new foil gets a row here and an entry there; test/foilkinds.test.js says when one is missing, or when a card has a kind of foil nobody has described.
//
//   from, before   the card's month, 202303 is March 2023
//   since          TCGplayer's product number: they grow with time, so it says when a version came out, also of an older card
//   set, rarity, version, name   what they must say
//   tag            one of these tags; without: none of these
//   print          'reverse' or 'holo'
//   part           'full', 'window', …, what foil.js found; subject: 'plain' or 'foil'
//   is             tera, paradox. trait: an Ancient Trait, whose foil is somewhere else
//   pokemon        true or false
//   no, noNot      card numbers. id, notId: product numbers
const numbers = list => { const s = new Set(); for (const x of list.split(' ')) { const [a, b = a] = x.split('-').map(Number); for (let i = a; i <= b; i++) s.add(i); } return s; };
const EX = /\b(EX|V)\b/, BASIC = ['basic-energy'], NOT_V = /^(?!.*\b(V|VMAX|VSTAR|GX)\b)/;
const NOW = { from: 202303, print: 'holo' }, SV_EX = / ex\b/, NOT_EX = /^(?!.* ex\b)/, NOT_BW = /^(?!.*(Black White|Classic Collection))/;
const PRIZE = /^(?!.*prerelease).*(league|championship|champion|\bplace\b|winner|finalist|staff|\btop \d|professor|player reward)/i;
const XYSM = { from: 201402, before: 202001 }, XYSM_HOLO = { ...XYSM, print: 'holo' }, SM = { from: 201612, before: 202001 };
const SWSH = { from: 202001, before: 202303, print: 'holo' };

export const KINDS = [
  // ── a version whose label names its foil ──
  ['label-symbols', 'parallel', { version: /\b(Ball|Energy|Energy Symbol|Team Rocket|Rocket|Symbol) pattern\b/i }],
  ['label-ice', 'ice', { version: /cracked ice/i }],
  ['label-cosmos', 'cosmos', { version: /cosmos|galaxy/i }],
  ['label-web', 'web', { version: /water web|wave holo/i }],
  ['label-line', 'line', { version: /line holo/i }],
  ['label-mirage', 'mirage', { version: /mirage/i }],
  ['label-tinsel', 'tinsel', { version: /tinsel|poster collection/i }],
  ['label-sheen', 'sheen', { version: /sheen/i }],
  ['label-mirror', 'mirror', { version: /mirror/i }],
  ['collector-chest-stars', 'stars', { version: /sparkle/i, from: 202303 }], // Meowscarada, Skeledirge and Quaquaval of the Fall 2023 Collector Chest: the star foil of ex cards
  ['label-sequin', 'sequin', { version: /sequin|general mills/i }],
  ['label-confetti', 'confetti', { version: /pixel|confetti|sparkle/i }],
  // ── single cards and small sets ──
  ['swsh-promos-cosmos', 'cosmos', { set: /^Sword & Shield Promos$/, no: numbers('10-13 26-29 31-34 39-42 46-48 51-54 58-60 70-75 79-82 92-95 116-120 126-129 132 135-138 172-175 177 189-192 209-212 220-222 231-234 244-247 273-279') }],
  ['sv-promos-cosmos', 'cosmos', { set: /^Scarlet & Violet Promos$/, no: numbers('9-12 23-26 40-43 46-48 61-64 93-96 99 119-122 137-140 149 155-158 167-172 185-188 199-202') }],
  ['me-promos-cosmos', 'cosmos', { set: /^Mega Evolution Promos$/, no: numbers('5 6 18-21 68 69 78 79 86 87') }],
  ['pop8-ice', 'ice', { set: /^POP Series 8$/, no: numbers('6-8 12 13 16') }],
  ['dragon-vault-blister', 'column', { set: /^Dragon Vault$/, version: /blister/i }], // the six that have the set's logo. The ones from the packs have tinsel
  ['first-full-art', 'column', { rarity: /^Ultra Rare$/, from: 201104, before: 201202 }], // not grooved yet
  ['stamped-energy', 'crosshatch', { set: /^(Call of Legends|Black & White)$/, tag: BASIC, version: /Play! Pok/ }],
  ['mcdonalds-first', 'mosaic', { set: /^McDonald's Promos 201[12]$/ }],
  ['radiant-collection', 'flakes', { set: /^Legendary Treasures: Radiant/ }], // a third smaller than the confetti of later promos
  ['victory-cup', 'crosshatch', { name: /^Victory Cup\b/ }], // around the picture
  ['league-energy', 'crosshatch', { set: /^League & Championship Cards$/, from: 200900, before: 201200, tag: BASIC }], // leagues and shops gave them away
  ['sv-energy-2023', 'cosmos', { set: /^Scarlet & Violet Energies$/, version: /2023/ }],
  ['sv-energy-symbols', 'parallel', { set: /^Scarlet & Violet Energies$/, version: /reverse/i, no: numbers('0-8') }],
  ['sv-energy-tinsel', 'tinsel', { set: /^Scarlet & Violet Energies$/, version: /reverse/i }],
  ['tcg-classic', 'confetti', { set: /^Trading Card Game Classic$/, name: /^(?!.* ex\b)/ }], // finer than the others: glitter
  ['celebrations-classics', 'beads', { set: /^Celebrations: Classic Collection$/ }],
  ['small-confetti', 'confetti', { set: /^McDonald's/ }],
  ['starless', 'sheen', { version: /starless/i }],
  ['call-energy', 'mirror', { set: /^Call of Legends$/, tag: BASIC }],
  ['ex-legendary-trios', 'ice', { set: /^(EX )?(Hidden Legends|FireRed & LeafGreen)$/, name: /^(Regirock|Regice|Registeel|Articuno|Zapdos|Moltres) ex\b/ }],
  ['base-machamp', 'starlight', { set: /^Base Set$/, version: /deck/i }], // only the 1st Edition Machamp from the later CD-ROM deck has cosmos
  ['ancient-mew-first', 'speckle', { name: /^Ancient Mew\b/, before: 200001 }], // the first Japanese one
  ['wizards-promos', 'cosmos', { set: /^Wizards Black Star/ }], // also Mew 9 and Meowth 10, printed when Base Set still had starlight
  // special prints of 2014 to 2019: Bulbapedia's set lists name the foil of each
  ['xy202', 'sheen', { set: /^XY Promos$/, no: numbers('202') }],
  ['sm-promo-stamped', 'web', { ...XYSM, set: /^SM Promos$/, no: numbers('190'), version: /stamp/i }], ['sm-promo-stamped', 'sheen', { ...XYSM, set: /^SM Promos$/, no: numbers('170 198-200'), version: /stamp/i }],
  ['sm190', 'sheen', { ...XYSM, set: /^SM Promos$/, no: numbers('190') }], ['sm-promo-boxes', 'cosmos', { ...XYSM, set: /^SM Promos$/, no: numbers('170 198-200') }],
  ['generations-commons', 'upright', { ...XYSM_HOLO, set: /^Generations$/, rarity: /^Common$/ }], // only the stamped ones are holos
  ['sm52-league', 'sheen', { ...XYSM, set: /^SM Base Set$/, no: numbers('52'), version: /league/i }],
  ['ao69-championship', 'mirror', { ...XYSM, set: /^Ancient Origins$/, no: numbers('69'), version: /championship|challenge/i }],
  ['championship-symbols', 'symbols', { ...XYSM_HOLO, set: /^(BREAKpoint|Fates Collide)$/, version: /championships/i }],
  ['toysrus-ces8', 'cosmos', { ...XYSM, set: /^Celestial Storm$/, no: numbers('8'), version: /toys r us/i }],
  ['xy-sm-decks', 'ice', { ...XYSM_HOLO, version: /^(?!.*non-holo).*holo \(deck exclusive\)/i }],
  ['xy-sm-gifts', 'cosmos', { ...XYSM_HOLO, version: /movie promo/i }], ['xy-sm-gifts', 'cosmos', { ...XYSM_HOLO, from: 201611, version: /toys r us|costco|library|gamestop/i }],
  ['xy-sm-gifts', 'cosmos', { ...XYSM_HOLO, ...SM, version: /^(Team Up|Unbroken Bonds|Cosmic Eclipse|Legendary Pokémon) stamp$/i }], ['xy-sm-gifts', 'cosmos', { ...XYSM_HOLO, set: /^Unbroken Bonds$/, version: /premium collection/i }], ['xy-sm-gifts', 'cosmos', { ...XYSM_HOLO, set: /^Ultra Prism$/, no: numbers('88'), version: /prerelease/i }],
  // Holos given away or sold apart from the packs since March 2024: shops, set stamps, prereleases of set cards, calendars. All 40 on collectors' photos are cosmos. Those of 2023 had the holo of the packs
  ['given-away', 'cosmos', { since: 543000, print: 'holo', part: 'frame', set: /^(?!.*(Promos|Energies|30th Celebration)$)/, version: /^(?!(Holo|Normal|Reverse holo|Regular)$)(?!.*(mirage|pumpkin|deck|metal|championship)).*\S/i, name: /^(?!.* ex\b)/ }],
  // ── reverse holos ──
  ['best-of-game', 'cosmos', { print: 'reverse', set: /^Best of (Promos|Game)$/i }],
  ['league-prizes', 'crosshatch', { print: 'reverse', from: 200711, before: 201501, version: PRIZE }], // from autumn 2015 on they have the reverse holo of their set
  ['league-prizes-swsh', 'crosshatch', { print: 'reverse', from: 202001, before: 202303, version: PRIZE }],
  ['ancient-trait', 'mirror', { print: 'reverse', trait: 1 }], // only around the picture
  ['team-plasma', 'mirror', { print: 'reverse', tag: ['team-plasma'] }],
  ['double-crisis', 'mirror', { print: 'reverse', set: /^Double Crisis$/ }],
  ['rotom', 'ice', { print: 'reverse', set: /^Rising Rivals$/, code: /^RT\d/ }],
  ['league-logo', 'plain', { print: 'reverse', from: 202303, pokemon: true, version: /^League promo|^Pokémon Day 2026$/i }], // the Play! Pokémon logo is in the foil behind the text (web/stamps.js draws it)
  ['paradox', 'mirror', { print: 'reverse', is: 'paradox' }], // Ancient and Future cards have rock layers and pixels printed there, and no symbols in the foil
  ['reverse-me', 'plain', { print: 'reverse', from: 202509 }],
  ['reverse-sv-late', 'tiles', { print: 'reverse', from: 202409 }],
  ['reverse-shrouded', 'chains', { print: 'reverse', from: 202408 }],
  ['reverse-sv', 'tiles', { print: 'reverse', from: 202303 }],
  ['reverse-swsh', 'chevron', { print: 'reverse', from: 202002 }],
  ['reverse-sm', 'bigsign', { print: 'reverse', from: 201612 }],
  ['reverse-evolutions', 'mirror', { print: 'reverse', from: 201611 }],
  ['reverse-bw-xy', 'symbols', { print: 'reverse', from: 201108 }],
  ['reverse-dp-hgss', 'mirror', { print: 'reverse', from: 200705 }],
  ['reverse-ex-late', 'rainbow', { print: 'reverse', from: 200604 }],
  ['reverse-legend-maker', 'cosmos', { print: 'reverse', from: 200602 }],
  ['reverse-delta', 'rainbow', { print: 'reverse', from: 200510 }],
  ['reverse-emerald-unseen', 'balls', { print: 'reverse', from: 200505 }],
  ['reverse-deoxys', 'pinwheel', { print: 'reverse', from: 200502 }],
  ['reverse-ex-energies', 'energies', { print: 'reverse', from: 200406 }],
  ['reverse-ecard-ex', 'rainbow', { print: 'reverse', from: 200209 }],
  ['reverse-legendary', 'firework', { print: 'reverse', from: 200205 }],
  ['reverse-first', 'cosmos', { print: 'reverse' }],
  // ── rare kinds of card ──
  ['celebration-classics', 'glitter', { set: /^30th Celebration Classic Collection$/ }], // "Confetti Holo" on the labels of BGS and CGC
  ['break', 'squares', { name: /\bBREAK\b/ }],
  ['radiant', 'radiant', { tag: ['radiant'] }], ['radiant', 'radiant', { rarity: /Radiant/ }],
  // 2020 to 2023
  ['celebrations', 'rainbow', { ...SWSH, set: /^Celebrations$/, part: 'window' }],
  ['swsh-gold-flat', 'sheen', { ...SWSH, set: /^Sword & Shield Promos$/, no: numbers('145 146') }],
  ['swsh-gold', 'golddust', { ...SWSH, part: 'full', tag: ['gold'] }],
  ['celebrations-metal', 'gold', { ...SWSH, set: /^Miscellaneous Cards & Products$/, version: /metal/i }],
  ['shining-fates-v', 'dust', { ...SWSH, set: /: Shiny Vault$/, part: 'full' }],
  ['shining-fates', 'rays', { ...SWSH, set: /: Shiny Vault$/ }],
  ['swsh-secret', 'dust', { ...SWSH, part: 'full', rarity: /^Secret Rare$/, without: ['gold', 'rainbow'], name: /\bV(MAX)?\b/ }],
  ['swsh-rainbow', 'dust', { ...SWSH, part: 'full', tag: ['rainbow'] }], ['swsh-rainbow', 'dust', { ...SWSH, part: 'full', rarity: /Rainbow/ }],
  ['amazing', 'dust', { ...SWSH, tag: ['amazing'] }], ['amazing', 'dust', { ...SWSH, rarity: /Amazing/ }],
  ['gallery', 'sheen', { ...SWSH, tag: ['gallery'], pokemon: true, name: NOT_V }], ['gallery', 'sheen', { ...SWSH, rarity: /^Promo$/, tag: ['full-art'], pokemon: true, name: NOT_V }],
  ['pikachu-160', 'etched', { ...SWSH, set: /^Crown Zenith$/, no: numbers('160') }],
  // since 2023
  ['futuristic', 'future', { ...NOW, rarity: /Futuristic|RGB/ }], ['futuristic', 'future', { ...NOW, id: [713256, 713257] }], // engraved all over
  ['sv-gold', 'gilt', { ...NOW, tag: ['gold'] }], ['sv-gold', 'gilt', { ...NOW, rarity: /Hyper Rare/ }],
  ['pikachu-30', 'fest', { ...NOW, rarity: /^Pikachu Rare$/ }],
  ['ace-spec', 'lattice', { ...NOW, rarity: /^ACE SPEC Rare$/ }],
  ['illustration', 'slant', { ...NOW, rarity: /^(Illustration|Shiny) Rare$/ }], ['illustration', 'slant', { ...NOW, rarity: /^Promo$/, part: 'full', tag: ['full-art'], name: NOT_EX }],
  ['sv-full-art', 'grooves', { ...NOW, rarity: /^(Ultra|Special Illustration|Shiny Ultra|Mega Attack) Rare$/ }], ['sv-full-art', 'grooves', { ...NOW, rarity: /^Promo$/, tag: ['full-art'], name: SV_EX }],
  ['tera-ex', 'tera', { ...NOW, part: 'full', name: SV_EX, is: 'tera', notId: [610383], rarity: NOT_BW }], ['mega-ex', 'tera', { ...NOW, part: 'full', name: /^Mega .* ex\b/, rarity: NOT_BW }], // Pikachu ex 28 of Prismatic Evolutions isn't a Tera card, though the lists say so
  ['double-rare-ex', 'stars', { ...NOW, part: 'full', name: SV_EX, rarity: NOT_BW }],
  // all years
  ['gold', 'gold', { tag: ['gold'] }], ['gold', 'gold', { rarity: /Hyper Rare|^Gold$/ }],
  ['rainbow', 'prism', { tag: ['rainbow'] }], ['rainbow', 'prism', { rarity: /Rainbow/ }],
  ['vmax', 'etched', { tag: ['vmax', 'vstar'] }],
  // full art of 2014 to 2019: grooves all over, and on them the light of its time
  ['radiant-collection-2016', 'upright', { ...XYSM, set: /Radiant Collection$/, part: 'full' }],
  ['xy-picture-promos', 'upright', { ...XYSM, name: /^Jirachi XY67A/i, partNot: 'reverse' }], ['xy-picture-promos', 'upright', { ...XYSM, set: /^XY Promos$/, part: 'full', name: /^(?!.*\b(EX|BREAK)\b)/, noNot: numbers('39 46 60') }], // smooth, within a flat border
  ['cosmic-eclipse-trainers', 'web', { ...XYSM, set: /^Cosmic Eclipse$/, rarity: /^Secret Rare$/, part: 'full' }], // Pokémon with their Trainers, within a flat yellow border
  ['hidden-fates-vault', 'carved', { ...XYSM, set: /: Shiny Vault$/, partNot: 'reverse' }], ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', tag: ['shiny'], from: 201908 }],
  ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', tag: ['full-art'] }], ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', tag: ['alt-art'], subject: undefined }],
  ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', rarity: /^Secret Rare$/, name: /\bEX\b/ }],
  ['shining-legends-2017', 'carved', { ...XYSM, subject: 'foil', partNot: 'reverse' }],
  ['shiny-full', 'etched', { part: 'full', tag: ['shiny'], from: 201908, before: 202303 }],
  ['gold-border-shiny', 'etched', { part: 'full', rarity: /^Secret Rare$/, from: 201211, before: 201401 }],
  ['alt-art', 'etched', { from: 201104, tag: ['alt-art'], part: 'full' }],
  ['textured-rares', 'etched', { from: 201104, rarity: /Black White|RGB|Futuristic|Mega Attack|Shiny Ultra|ACE SPEC/ }],
  ['full-art', 'etched', { from: 201202, tag: ['full-art'], without: ['illustration-rare'] }],
  // ── the other holos ──
  ['deck-holos', 'cosmos', { version: /deck/i, before: 202303 }], // cracked ice ones say so
  ['black-white-flare', 'tinsel', { set: /^(Black Bolt|White Flare)$/, partNot: 'full' }],
  ['shining-delta', 'rainbow', { subject: 'foil', before: 200704 }], // the Pokémon itself is foil, without dots
  ['legendary-holos', 'starlight', { set: /^Legendary Collection$/ }], // once more, as every scan of them shows
  ['ex-energy', 'rainbow', { tag: BASIC, set: /^(EX )?(Holon Phantoms|Power Keepers)$/ }], // Emerald's have cosmos
  ['prism-star', 'web', { rarity: /^Prism Rare$/ }],
  ['gx', 'web', { part: 'full', subject: 'plain', name: /\bGX\b/ }], // like the holos of their time, all over the card
  ['ex-v', 'sheen', { part: 'full', from: 201104, before: 202303 }],
  ['ex-v', 'sheen', { part: 'full', from: 201104, set: /^Sword & Shield/ }],
  ['promos-2011-2019', 'cosmos', { rarity: /Promo/, partNot: 'full', from: 201104, before: 201912, version: /^(?!.*(stamp|prerelease))/i }],
  ['holo-sv', 'mirage', { from: 202303 }],
  ['holo-swsh', 'line', { from: 202002 }],
  ['holo-sm', 'web', { from: 201612 }],
  ['holo-evolutions', 'starlight', { from: 201611 }],
  ['holo-xy', 'sheen', { from: 201402 }],
  ['holo-bw', 'tinsel', { from: 201104 }],
  ['holo-cosmos', 'cosmos', { from: 200002 }],
  ['holo-first', 'starlight', {}],
];

export const isReverse = c => c.area?.how ? c.area.how === 'r' : c.area?.kind === 'reverse' || /reverse/i.test(c.variant) || /-r$/.test(c.id) || !!c.tags?.includes('reverse-holo');
const CHECK = {
  from: (c, v) => (c.d ?? 0) >= v, before: (c, v) => (c.d ?? 0) < v, set: (c, v) => v.test(c.set ?? ''), rarity: (c, v) => v.test(c.rarity ?? ''), version: (c, v) => v.test(c.variant ?? ''), name: (c, v) => v.test(c.name ?? ''), code: (c, v) => v.test(c.no ?? ''),
  tag: (c, v) => v.some(t => c.tags?.includes(t)), without: (c, v) => !v.some(t => c.tags?.includes(t)), print: (c, v) => isReverse(c) === (v === 'reverse'), part: (c, v) => c.area?.kind === v, partNot: (c, v) => c.area?.kind !== v, subject: (c, v) => c.area?.subject === v,
  is: (c, v) => !!c[v], trait: (c, v) => c.area?.trait === v, since: (c, v) => +c.pid >= v, noNot: (c, v) => !v.has(+(/\d+/.exec(c.no)?.[0] ?? 0)), id: (c, v) => v.includes(+c.pid), notId: (c, v) => !v.includes(+c.pid), pokemon: (c, v) => !!c.sp?.length === v, no: (c, v) => v.has(+(/\d+/.exec(c.no)?.[0] ?? 0)),
};
const RULES = KINDS.map(([id, pattern, when]) => [id, pattern, Object.entries(when).map(([k, v]) => [CHECK[k], v])]);
// → [name, pattern] of the card's foil, or null when it has none.
export const kindOf = c => { if (c.area?.kind === 'none') return null; const hit = RULES.find(([, , checks]) => checks.every(([f, v]) => f(c, v))); return hit && [hit[0], hit[1]]; };
