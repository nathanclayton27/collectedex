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
//   among          card numbers by set, for cards one by one
//   apart          true: not from a pack, so a promo or a version with a stamp, a shop or an event in its label
// Promos, prereleases and stamped cards don't follow the holos of their set, and those of one year have two or three different foils. So each needs a row with evidence. One without gets the row 'unproven' and a foil without a pattern.
const numbers = list => { const s = new Set(); for (const x of list.split(' ')) { const [a, b = a] = x.split('-').map(Number); for (let i = a; i <= b; i++) s.add(i); } return s; };
const BASIC = ['basic-energy'], NOT_V = /^(?!.*\b(V|VMAX|VSTAR|GX)\b)/;
const NOW = { from: 202303, print: 'holo' }, SV_EX = / ex\b/, NOT_EX = /^(?!.* ex\b)/, NOT_BW = /^(?!.*(Black White|Classic Collection))/;
const INTERNATIONALS = /(North America|Latin America|Europe|Oceania)( International)? Championship/i;
const PRIZE = /^(?!.*prerelease).*(league|championship|champion|\bplace\b|winner|finalist|staff|\btop \d|professor|player reward)/i;
const XYSM = { from: 201402, before: 202001 }, XYSM_HOLO = { ...XYSM, print: 'holo' }, SM = { from: 201612, before: 202001 };
const SWSH = { from: 202001, before: 202303, print: 'holo' };

const BLACK_WHITE = 'Black and White Promos', SWORD = 'Sword & Shield Promos', PICTURE = { print: 'holo', partNot: 'full' };
const among = sets => Object.fromEntries(Object.entries(sets).map(([set, list]) => [set, numbers(list)]));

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
  ['general-mills-2021', 'badges', { version: /general mills/i, from: 202001 }],
  ['label-sequin', 'sequin', { version: /sequin|general mills/i }],
  ['label-cosmos', 'cosmos', { version: /^Pixel holo$/i }], // Kyogre of Crown Zenith: cosmos of coarse grains, as on Prize Packs
  // ── single cards and small sets ──
  ['swsh-promos-cosmos', 'cosmos', { set: /^Sword & Shield Promos$/, no: numbers('10-13 26-29 31-34 39-42 46-48 51-54 58-60 70-75 79-82 92-95 116-120 126-129 132 135-138 144 153 172-175 177 189-192 209-212 231-234 244-247 273-279') }],
  ['sv-promos-glitter', 'tera', { set: /^Scarlet & Violet Promos$/, no: numbers('191 192') }], // Sprigatito and Fuecoco with the logo of Horizons: fine glitter (scan)
  ['sv-promos-cosmos', 'cosmos', { set: /^Scarlet & Violet Promos$/, no: numbers('9-12 23-26 40-43 46-48 61-64 93-96 99 119-122 137-140 149 155-158 167-172 185-188 199-202') }],
  ['me-promos-cosmos', 'cosmos', { set: /^Mega Evolution Promos$/, no: numbers('5-8 18-21 68 69 78 79 86 87 94-98 115 116') }],
  ['pop8-ice', 'ice', { set: /^POP Series 8$/, no: numbers('6-8 12 13 16') }],
  ['pop9-rotom', 'ice', { print: 'holo', set: /^POP Series 9$/, no: numbers('5') }], // the others of that series have cosmos
  ['label-cosmos', 'cosmos', { set: /^Dragon Vault$/, version: /blister/i, name: /^Dragonite\b/ }], // from XY's boxes and blisters of 2014, without a logo (scan)
  ['dragon-vault-blister', 'column', { set: /^Dragon Vault$/, version: /blister/i }], // the five that have the set's logo. The ones from the packs have tinsel
  ['secret-pikachu-meowth', 'upright', { set: /^(Black & White|Noble Victories)$/, rarity: /^Secret Rare$/ }], // turned around: the Pokémon is foil, what's behind it isn't. And on Pikachu's card the Lightning sign behind the text, on Meowth's all the silver
  ['first-full-art', 'column', { rarity: /^Ultra Rare$/, from: 201104, before: 201202 }], // not grooved yet
  ['first-full-art', 'column', { print: 'holo', among: among({ [BLACK_WHITE]: '43' }) }], // Landorus: smooth (scan)
  ['stamped-energy', 'crosshatch', { set: /^(Call of Legends|Black & White)$/, tag: BASIC, version: /Play! Pok/ }],
  ['mcdonalds-first', 'mosaic', { set: /^McDonald's Promos 201[12]$/ }],
  ['radiant-collection', 'flakes', { set: /^Legendary Treasures: Radiant/ }], // a third smaller than the confetti of later promos
  ['victory-cup', 'crosshatch', { name: /^Victory Cup\b/ }], // around the picture
  ['victory-cup', 'crosshatch', { name: /^Victory Medal$/, version: /2010–2011/ }], // on the medal and the logo
  ['league-first', 'cosmos', { set: /^League & Championship Cards$/, before: 200300 }], ['league-patches', 'patches', { set: /^League & Championship Cards$/, from: 200600, before: 200700, tag: BASIC }], ['league-mirror-energy', 'mirror', { set: /^League & Championship Cards$/, from: 200700, before: 200800, tag: BASIC }],
  ['league-energy', 'crosshatch', { set: /^League & Championship Cards$/, from: 200900, before: 201200, tag: BASIC }], // leagues and shops gave them away
  ['sv-energy-2023', 'cosmos', { set: /^Scarlet & Violet Energies$/, version: /2023/ }],
  ['sv-energy-symbols', 'chains', { set: /^Scarlet & Violet Energies$/, version: /reverse/i, no: numbers('0-8') }],
  ['sv-energy-tinsel', 'tinsel', { set: /^Scarlet & Violet Energies$/, version: /reverse/i }],
  ['tcg-classic', 'confetti', { set: /^Trading Card Game Classic$/, name: /^(?!.* ex\b)/ }], // finer than the others: glitter
  ['double-rare-ex', 'stars', { set: /^Trading Card Game Classic$/ }], // its three Pokémon ex
  ['celebrations-classics', 'beads', { set: /^Celebrations: Classic Collection$/ }],
  ['small-confetti', 'confetti', { set: /^McDonald's/ }],
  ['starless', 'sheen', { version: /starless/i }],
  ['call-energy', 'mirror', { set: /^Call of Legends$/, tag: BASIC }],
  ['ex-legendary-trios', 'ice', { set: /^(EX )?(Hidden Legends|FireRed & LeafGreen)$/, name: /^(Regirock|Regice|Registeel|Articuno|Zapdos|Moltres) ex\b/ }],
  ['base-machamp', 'starlight', { set: /^Base Set$/, version: /deck/i }], // only the 1st Edition Machamp from the later CD-ROM deck has cosmos
  ['ancient-mew-first', 'speckle', { name: /^Ancient Mew\b/, before: 200001 }], // the first Japanese one
  ['wizards-promos', 'cosmos', { set: /^Wizards Black Star/ }], // also Mew 9 and Meowth 10, printed when Base Set still had starlight
  // ── promos, by number ──
  ['promos-tinsel', 'tinsel', { ...PICTURE, among: among({ [BLACK_WHITE]: '1-5 20-22 32 40 48 51 53 60 75 80 84' }) }],
  ['promos-ice', 'ice', { ...PICTURE, among: among({ [BLACK_WHITE]: '70-72', 'HGSS Promos': '16 17 24 25' }) }],
  ['promos-mirror', 'mirror', { print: 'reverse', among: among({ [BLACK_WHITE]: '41 42 52 100' }) }], // foil around the picture
  ['promos-sheen', 'sheen', { ...PICTURE, among: among({ 'XY Promos': '1-4 10 13 21 31 32 36-39 46 60 68 94 127-130 144-147 153 156 202-210' }) }],
  ['promos-sheen', 'sheen', { ...PICTURE, among: among({ 'SM Promos': '170 198-200' }), version: /stamp/i }], ['promos-sheen', 'sheen', { ...PICTURE, among: among({ 'SM Promos': '190' }), version: /^(?!.*stamp)/i }],
  ['promos-web', 'web', { ...PICTURE, among: among({ 'SM Promos': '1-3 10-13 18-21 46-49 72-75 83 94-97 115-118 127-132 149-152 158-161 179-182 190 202-205 218-221' }) }],
  ['promos-cosmos', 'cosmos', { print: 'holo', name: /^(?!.*\b(EX|GX|BREAK)\b)/, among: among({
    [BLACK_WHITE]: '6-13 17-19 23-27 33 34 44 49 56-59 64 66 67 76 79 85-94 97 98', // XY49, 57 to 59, 92 and 93 have it all over the card
    'XY Promos': '5 6 11 12 14-16 22-24 26 40 47-52 56-59 64 65 67 88-90 92 93 95 96 100 101 109 131 132 137-143 152 160-165 178 179 184 187-197',
    'SM Promos': '6-9 15 22-31 40-45 51-55 61 64 65 76 77 81 85-89 92 93 98 99 105-107 119 120 123 124 135 136 140 142-145 153 154 157 162-165 170 177 183-185 194 198-200 206-209 214 215 222-227 234 235 243',
  }) }],
  ['promos-cosmos', 'cosmos', { print: 'holo', name: /\bEX\b/, among: among({ [BLACK_WHITE]: '36-38' }) }], // from the tins of spring 2012, all over: the dots are in the bar with the EX rule, too (scans); BW45, 83 and 96 are smooth there
  ['promos-cosmos', 'cosmos', { ...PICTURE, pokemon: true, set: /^Alternate Art Promos$/, from: 201801, before: 202002 }], // new pictures of cards of Sun & Moon, from blisters and small boxes
  ['promos-line', 'line', { ...PICTURE, among: among({ [SWORD]: '1-3 6-9 22-25 35-38 66-69 88-91 112-115 122-125 168-171 178 185-188 205-208 240-243 269-272' }) }],
  ['full-art', 'etched', { print: 'holo', among: among({ [SWORD]: '260' }) }], // Charizard V, which the lists don't call full art
  ['swsh-promos-smooth', 'sheen', { ...PICTURE, among: among({ [SWORD]: '220-222' }) }], // the starters of Pokémon GO. With cosmos in blisters, which their label says
  ['given-away', 'cosmos', { ...PICTURE, among: among({ 'Scarlet & Violet Promos': '221-223' }) }], // Professor's Research for the Professor Program (pokumon.com; its scan of 221)
  ['sv-promos-shiny', 'slant', { ...PICTURE, among: among({ 'Scarlet & Violet Promos': '69-71 76 77 79 80 82 83' }) }], // shiny Pokémon on silver, like the Shiny Rares of Paldean Fates
  ['promos-mirage', 'mirage', { ...PICTURE, among: among({ 'Scarlet & Violet Promos': '1-3 5-8 19-22 36-39 57-60 89-92 115-118 133-136 151-154 181-184', 'Mega Evolution Promos': '1-4 14-17 64-67 74-77 82-85 111-114' }) }],
  ['promos-2003-2010', 'cosmos', { print: 'holo', set: /^((Nintendo|Diamond & Pearl|HGSS|Pikachu World Collection) Promos|Rumble)$/ }], // Lapras HGSS14 is in no list, but its scan shows the dust; of Rumble, Venusaur, Pikachu and Mewtwo are holo, with the discs in their scans, the other 13 aren't
  // ── versions of set cards from prereleases, leagues, shops and boxes, one by one ──
  ['stamped-cosmos', 'cosmos', { ...PICTURE, apart: true, among: among({ 'Ruby & Sapphire': '93 94', Sandstorm: '1 93', Dragon: '15 19 98-100', 'POP Series 1': '3', 'HeartGold SoulSilver': '28', Unleashed: '13', Undaunted: '17', Triumphant: '20', 'Call of Legends': '33', 'Darkness Ablaze': '156', 'Vivid Voltage': '131', 'Battle Styles': '82' }), version: /^(?!.*(EB Games|Play! Pok))/i }], ['stamped-cosmos', 'cosmos', { id: [125567] }], // the last is the League's Rainbow Energy (photo)
  ['stamped-tinsel', 'tinsel', { ...PICTURE, among: among({ 'Black & White': '25', 'Emerging Powers': '53', 'Noble Victories': '43', 'Next Destinies': '12' }), version: /prerelease/i }],
  ['stamped-sheen', 'sheen', { ...PICTURE, apart: true, among: among({ 'XY Base Set': '17 86', 'Phantom Forces': '95' }) }], ['stamped-sheen', 'sheen', { ...PICTURE, among: among({ Evolutions: '11 34 51 53 59' }), version: /prerelease|league/i }],
  ['battle-arena', 'sheen', { print: 'holo', set: /^Alternate Art Promos$/, code: /^(92A\/108|98A\/122|107A\/122|146A\/162)$/ }], ['battle-arena', 'sheen', { print: 'holo', tag: BASIC, set: /^Deck Exclusives$/, version: /2013/ }], // Trainers and Energy cards from the decks of 2014 to 2016
  ['kalos-starter', 'sheen', { ...PICTURE, set: /^Kalos Starter Set$/ }], // of November 2013, already with the holo of 2014
  ['stamped-web', 'web', { ...PICTURE, apart: true, among: among({ 'Guardians Rising': '8 15', 'Burning Shadows': '18 19' }) }],
  ['stamped-line', 'line', { ...PICTURE, apart: true, among: among({ 'Sword & Shield Base Set': '11 31 55', 'Lost Origin': '76', 'Silver Tempest': '131', 'Shining Fates': '58' }), version: /^(?!.*Play! Pok)/ }], ['stamped-line', 'line', { id: [274412] }], // the last is Hisuian Typhlosion 52 from GameStop (photo)
  ['stamped-mirage', 'mirage', { ...PICTURE, set: /^Paldea Evolved$/, version: /collector chest|gamestop/i }],
  ['calendar', 'cosmos', { ...PICTURE, version: /holiday calendar/i }],
  ['trick-or-trade', 'mirage', { ...PICTURE, version: /pumpkin/i, since: 515000 }], ['trick-or-trade-2022', 'line', { ...PICTURE, version: /pumpkin/i }], // the older cards of 2023's packs, too, have the foil of 2023
  ['prize-pack', 'cosmos', { ...PICTURE, version: /^Play! Pok/, since: 500000 }], ['prize-pack-first', 'line', { ...PICTURE, version: /^Play! Pok/, from: 202001 }], ['prize-pack', 'cosmos', { print: 'holo', tag: BASIC, version: /^Play! Pok/, since: 500000 }], ['prize-pack-first', 'line', { print: 'holo', tag: BASIC, version: /^Play! Pok/, from: 202001 }], // from Series 3 on, but only where the foil isn't all over the card
  // special prints of 2014 to 2019: Bulbapedia's set lists name the foil of each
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
  ['given-away', 'cosmos', { print: 'holo', set: /^30th Celebration$/, version: /favorite/i }], // Mewtwo 63 from a shop, by the same table as the others
  // ── reverse holos ──
  ['best-of-game', 'cosmos', { print: 'reverse', set: /^Best of (Promos|Game)$/i }],
  ['unproven', 'plain', { print: 'reverse', set: /^League & Championship Cards$/, before: 200900 }],
  ['league-mirror', 'mirror', { print: 'reverse', version: /league|championship/i, among: among({ 'Dark Explorers': '94', 'Boundaries Crossed': '134', 'Plasma Storm': '120', 'Legendary Treasures': '109', 'Kalos Starter Set': '34 36 39', BREAKthrough: '78 101-103 138 145', 'Steam Siege': '103 104' }) }],
  ['stamped-plasma', 'crosshatch', { print: 'reverse', set: /^Plasma Freeze$/, no: numbers('106'), version: /Play! Pok/ }],
  ['league-prizes', 'crosshatch', { print: 'reverse', from: 200711, before: 201501, version: PRIZE }], // from autumn 2015 on they have the reverse holo of their set
  ['blister-mirror', 'mirror', { print: 'reverse', version: /^blister/i, among: among({ 'Dark Explorers': '67' }) }], // the Variety Blisters of September 2012
  ['ancient-trait', 'mirror', { print: 'reverse', trait: 1 }], // only around the picture
  ['team-plasma', 'mirror', { print: 'reverse', tag: ['team-plasma'] }],
  ['double-crisis', 'mirror', { print: 'reverse', set: /^Double Crisis$/ }],
  ['rotom', 'ice', { print: 'reverse', set: /^Rising Rivals$/, code: /^RT\d/ }], ['pop9-raichu', 'ice', { print: 'reverse', set: /^POP Series 9$/, no: numbers('3') }],
  ['nintendo-reverse', 'rainbow', { print: 'reverse', set: /^Nintendo Promos$/ }], // also Scizor 10, from the time of the little energy symbols
  ['energy-holo', 'symbols', { print: 'reverse', set: /^Black & White$/, version: /^Energy holo/i }], // three from a set of 2012, with that year's reverse holo
  ['league-logo', 'plain', { print: 'reverse', from: 202303, version: /^League promo|^Pokéween|^Pokémon Day 2026$/i }], // the Play! Pokémon logo is in the foil behind the text (web/stamps.js draws it), and nothing else
  ['championship-logo', 'mirror', { print: 'reverse', from: 201702, before: 202303, pokemon: false, version: INTERNATIONALS }], ['championship-logo', 'plain', { print: 'reverse', from: 202303, before: 202503, pokemon: false, version: INTERNATIONALS }], // the same on the Trainers of the International Championships (photos of 14), also on Choice Band 121A and Pokémon Communication 152A, whose lists say 2021 and 2020
  ['professor-cosmos', 'cosmos', { print: 'reverse', version: /professor|\b(top \d|finalist|champion|staff)\b/i, among: among({ 'Twilight Masquerade': '146', 'Prismatic Evolutions': '109', 'Perfect Order': '84' }) }], // the set's tiles or nothing is printed on it
  ['paradox', 'plain', { print: 'reverse', is: 'paradox' }], // Ancient and Future cards have rock layers and pixels printed there, and no symbols in the foil
  ['reverse-me', 'plain', { print: 'reverse', from: 202509 }],
  ['reverse-sv-late', 'tiles', { print: 'reverse', from: 202409 }],
  ['reverse-shrouded', 'chains', { print: 'reverse', from: 202408 }],
  ['reverse-sv', 'tiles', { print: 'reverse', from: 202303 }],
  ['energy-swsh', 'plain', { print: 'reverse', from: 202002, tag: BASIC }], // no arrows on them (scan of Champion's Path)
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
  ['celebrations-metal', 'metal', { ...SWSH, set: /^Miscellaneous Cards & Products$/, version: /metal/i }],
  ['shining-fates-v', 'dust', { ...SWSH, set: /: Shiny Vault$/, part: 'full' }],
  ['shining-fates', 'rays', { ...SWSH, set: /: Shiny Vault$/ }],
  ['swsh-alternate', 'flitter', { ...SWSH, part: 'full', rarity: /^Secret Rare$/, tag: ['alt-art'], name: /\bVMAX\b/ }],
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
  ['secret-item-2012', 'carved', { set: /^Dark Explorers$/, no: numbers('111') }], // Pokémon Catcher: only what it shows is golden, and the whole card is grooved
  ['gold', 'gold', { tag: ['gold'] }], ['gold', 'gold', { rarity: /Hyper Rare|^Gold$/ }],
  ['rainbow', 'prism', { tag: ['rainbow'] }], ['rainbow', 'prism', { rarity: /Rainbow/ }],
  ['vmax', 'etched', { tag: ['vmax', 'vstar'] }],
  // full art of 2012 to 2019: grooves all over, and on them the light of its time
  ['bw-full-art', 'carved', { print: 'holo', from: 201202, before: 201401, tag: ['full-art'] }], // the same grooves as in XY (scans of Professor Juniper 116 and Articuno EX 132)
  ['radiant-collection-2016', 'upright', { ...XYSM, set: /Radiant Collection$/, part: 'full' }],
  ['xy-smooth-ex', 'upright', { ...XYSM, set: /^XY Promos$/, no: numbers('121-124') }], // full art, but smooth: Pikachu EX beside its jumbo in a photo, and a scan of Venusaur EX XY123. Mew EX XY126 has grooves (scan), so Mewtwo EX XY125 from the same box, too
  ['xy-picture-promos', 'upright', { ...XYSM, set: /^Alternate Art Promos$/, code: /^XY67A/i, partNot: 'reverse' }], ['xy-picture-promos', 'upright', { ...XYSM, set: /^XY Promos$/, part: 'full', name: /^(?!.*\b(EX|BREAK)\b)/ }], // smooth, within a flat border
  ['cosmic-eclipse-trainers', 'web', { ...XYSM, set: /^Cosmic Eclipse$/, rarity: /^Secret Rare$/, part: 'full' }], // Pokémon with their Trainers, within a flat yellow border
  ['hidden-fates-vault', 'carved', { ...XYSM, set: /: Shiny Vault$/, partNot: 'reverse' }], ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', tag: ['shiny'], from: 201908 }],
  ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', tag: ['full-art'] }], ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', tag: ['alt-art'], subject: undefined }], ['xy-sm-full-art', 'carved', { part: 'full', set: /^Alternate Art Promos$/, from: 202001, name: /\bGX\b/ }], // three GX of Sun & Moon that came out later
  ['xy-sm-full-art', 'carved', { ...XYSM, from: 201502, part: 'full', rarity: /^Secret Rare$/, name: /\bEX\b/ }], // the secret Megas of 2014 are as smooth as the regular ones
  ['xy-sm-full-art', 'carved', { ...XYSM, part: 'full', among: among({ 'SM Promos': '191 233' }) }], // Mewtwo & Mew GX: grooves also on the two (scan). Eevee GX of the box with two special cards: grooves like worms all over the background (scan). Pikachu GX SM232 from the same series is smooth (photo)
  ['shining-legends-2017', 'carved', { ...XYSM, subject: 'foil', partNot: 'reverse' }],
  ['shiny-full', 'etched', { part: 'full', tag: ['shiny'], from: 201908, before: 202303 }],
  ['gold-border-shiny', 'carved', { part: 'full', rarity: /^Secret Rare$/, from: 201211, before: 201401 }],
  ['alt-art', 'etched', { from: 201104, tag: ['alt-art'], part: 'full' }],
  ['textured-rares', 'grooves', { from: 201104, rarity: /Black White|RGB|Futuristic|Mega Attack|Shiny Ultra|ACE SPEC/ }],
  ['full-art', 'etched', { from: 201202, tag: ['full-art'], without: ['illustration-rare'] }],
  // ── the other holos ──
  ['deck-ice', 'ice', { ...PICTURE, version: /deck exclusive/i, among: among({ 'Call of Legends': '34', 'Emerging Powers': '40 62', 'Boundaries Crossed': '100 102', 'Plasma Storm': '62 94', 'Plasma Freeze': '11 23', 'Plasma Blast': '10 13' }) }],
  ['delta-decks', 'rainbow', { ...PICTURE, set: /^Holon Phantoms$/, version: /deck/i }], ['delta-decks', 'rainbow', { ...PICTURE, set: /^POP Series 5$/, no: numbers('14 15') }],
  ['deck-holos', 'cosmos', { ...PICTURE, version: /deck/i, before: 201104 }], // cracked ice ones say so
  // nobody has shown or described these
  ['unproven', 'sheen', { ...PICTURE, apart: true, from: 200200, before: 202303 }], ['holo-bw', 'tinsel', { ...PICTURE, set: /^BW Trainer Kit/ }], ['holo-sm', 'web', { ...PICTURE, set: /^SM Trainer Kit/ }],
  ['unproven', 'sheen', { print: 'holo', tag: BASIC, set: /^League & Championship Cards$/, before: 202303 }],
  ['unproven', 'mirage', { ...PICTURE, apart: true, from: 202303 }],
  ['celebration-30', 'mirage', { ...PICTURE, set: /^30th Celebration$/ }],
  ['black-white-flare', 'tinsel', { set: /^(Black Bolt|White Flare)$/, partNot: 'full' }],
  ['shining-delta', 'rainbow', { subject: 'foil', before: 200704 }], // the Pokémon itself is foil, without dots
  ['legendary-holos', 'starlight', { set: /^Legendary Collection$/ }], // once more, as every scan of them shows
  ['ex-energy', 'rainbow', { tag: BASIC, set: /^(EX )?(Holon Phantoms|Power Keepers)$/ }], // Emerald's have cosmos
  ['prism-star', 'web', { rarity: /^Prism Rare$/ }],
  ['gx', 'web', { part: 'full', subject: 'plain', name: /\bGX\b/ }], // like the holos of their time, all over the card
  ['ex-v', 'sheen', { part: 'full', from: 201104, before: 202303 }],
  ['ex-v', 'sheen', { part: 'full', from: 201104, set: /^Sword & Shield/ }],
  ['holo-sv', 'mirage', { from: 202303 }],
  ['holo-swsh', 'line', { from: 202002 }],
  ['holo-sm', 'web', { from: 201612 }],
  ['holo-evolutions', 'starlight', { from: 201611 }],
  ['holo-xy', 'sheen', { from: 201402 }],
  ['shiny-yellow-border', 'upright', { set: /^(Next Destinies|Dark Explorers|Dragons Exalted)$/, rarity: /^Secret Rare$/ }], // smooth foil with thin ridges behind the Pokémon, and the sign of its type behind the text
  ['holo-bw', 'tinsel', { from: 201104 }],
  ['holo-cosmos', 'cosmos', { from: 200002 }],
  ['holo-first', 'starlight', {}],
];

export const isReverse = c => c.area?.how ? c.area.how === 'r' : c.area?.kind === 'reverse' || /reverse/i.test(c.variant) || /-r$/.test(c.id) || !!c.tags?.includes('reverse-holo');
const CHECK = {
  from: (c, v) => (c.d ?? 0) >= v, before: (c, v) => (c.d ?? 0) < v, set: (c, v) => v.test(c.set ?? ''), rarity: (c, v) => v.test(c.rarity ?? ''), version: (c, v) => v.test(c.variant ?? ''), name: (c, v) => v.test(c.name ?? ''), code: (c, v) => v.test(c.no ?? ''),
  tag: (c, v) => v.some(t => c.tags?.includes(t)), without: (c, v) => !v.some(t => c.tags?.includes(t)), print: (c, v) => isReverse(c) === (v === 'reverse'), part: (c, v) => c.area?.kind === v, partNot: (c, v) => c.area?.kind !== v, subject: (c, v) => c.area?.subject === v,
  is: (c, v) => !!c[v], trait: (c, v) => c.area?.trait === v, since: (c, v) => +c.pid >= v, noNot: (c, v) => !v.has(+(/\d+/.exec(c.no)?.[0] ?? 0)), id: (c, v) => v.includes(+c.pid), notId: (c, v) => !v.includes(+c.pid), pokemon: (c, v) => !!c.sp?.length === v, among: (c, v) => !!v[c.set]?.has(+(/\d+/.exec(c.no)?.[0] ?? 0)), apart: (c, v) => (/^Promo$/.test(c.rarity ?? '') || !/^(Holo|Normal|Regular|Unlimited|1st Edition|Reverse holo|)$/i.test(c.variant ?? '')) === v, no: (c, v) => v.has(+(/\d+/.exec(c.no)?.[0] ?? 0)),
};
const RULES = KINDS.map(([id, pattern, when]) => [id, pattern, Object.entries(when).map(([k, v]) => [CHECK[k], v])]);
// → [name, pattern] of the card's foil, or null when it has none.
export const kindOf = c => { if (c.area?.kind === 'none') return null; const hit = RULES.find(([, , checks]) => checks.every(([f, v]) => f(c, v))); return hit && [hit[0], hit[1]]; };
