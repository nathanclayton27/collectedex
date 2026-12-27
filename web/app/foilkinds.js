// Every kind of foil Pokémon cards have, one row each, from the top: the first row that fits a card decides its pattern (foilart.js draws them).
// What the foil of a kind looks like, where it is and how we know (photos, scans, labels of grading companies, or nobody has shown one yet): site/foils.json, under the same name.
// A new foil gets a row here and an entry there; test/foilkinds.test.js says when one is missing, or when a card has a kind of foil nobody has described.
//
//   from, before   the card's month, 202303 is March 2023
//   set, rarity, version, name   what they must say
//   tag            one of these tags; without: none of these
//   print          'reverse' or 'holo'
//   part           'full', 'window', …, what foil.js found; subject: 'plain' or 'foil'
//   is             tera, paradox
//   no             card numbers
const numbers = list => { const s = new Set(); for (const x of list.split(' ')) { const [a, b = a] = x.split('-').map(Number); for (let i = a; i <= b; i++) s.add(i); } return s; };
const EX = /\b(EX|V)\b/, BASIC = ['basic-energy'];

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
  ['label-confetti', 'confetti', { version: /pixel|sequin|confetti|general mills|sparkle/i }],
  ['label-crosshatch', 'crosshatch', { version: /crosshatch/i }],
  ['label-starlight', 'starlight', { version: /starlight/i }],
  // ── single cards and small sets ──
  ['swsh-promos-cosmos', 'cosmos', { set: /^Sword & Shield Promos$/, no: numbers('10-13 26-29 31-34 39-42 46-48 51-54 58-60 70-75 79-82 92-95 116-120 126-129 172-175 177 189-192 209-212 220-222 231-234 244-247 273-279') }],
  ['sv-promos-cosmos', 'cosmos', { set: /^Scarlet & Violet Promos$/, no: numbers('9-12 23-26 40-43 46-48 61-64 93-96 99 119-122 137-140 149 155-158 167-172 185-188 199-202') }],
  ['me-promos-cosmos', 'cosmos', { set: /^Mega Evolution Promos$/, no: numbers('5 6 18-21 68 69 78 79 86 87') }],
  ['pop8-ice', 'ice', { set: /^POP Series 8$/, no: numbers('6-8 12 13 16') }],
  ['league-energy', 'crosshatch', { set: /^League & Championship Cards$/, from: 200900, before: 201200, tag: BASIC }], // leagues and shops gave them away
  ['sv-energy-2023', 'cosmos', { set: /^Scarlet & Violet Energies$/, version: /2023/ }],
  ['sv-energy-symbols', 'parallel', { set: /^Scarlet & Violet Energies$/, version: /reverse/i, no: numbers('0-8') }],
  ['sv-energy-tinsel', 'tinsel', { set: /^Scarlet & Violet Energies$/, version: /reverse/i }],
  ['tcg-classic', 'confetti', { set: /^Trading Card Game Classic$/, name: /^(?!.* ex\b)/ }], // finer than the others: glitter
  ['small-confetti', 'confetti', { set: /^McDonald's|Celebrations: Classic Collection|Legendary Treasures: Radiant Collection/ }],
  ['starless', 'sheen', { version: /starless/i }],
  ['call-energy', 'mirror', { set: /^Call of Legends$/, tag: BASIC }],
  ['ex-legendary-trios', 'ice', { set: /^(EX )?(Hidden Legends|FireRed & LeafGreen)$/, name: /^(Regirock|Regice|Registeel|Articuno|Zapdos|Moltres) ex\b/ }],
  // ── reverse holos ──
  ['best-of-game', 'cosmos', { print: 'reverse', set: /^Best of (Promos|Game)$/i }],
  ['league-prizes', 'crosshatch', { print: 'reverse', from: 200711, before: 202303, version: /^(?!.*prerelease).*(league|championship|champion|\bplace\b|winner|finalist|staff|\btop \d|professor|player reward)/i }],
  ['team-plasma', 'mirror', { print: 'reverse', tag: ['team-plasma'] }],
  ['double-crisis', 'mirror', { print: 'reverse', set: /^Double Crisis$/ }],
  ['rotom', 'ice', { print: 'reverse', set: /^Rising Rivals$/, code: /^RT\d/ }],
  ['paradox', 'mirror', { print: 'reverse', is: 'paradox' }], // Ancient and Future cards have rock layers and pixels printed there, and no symbols in the foil
  ['reverse-me', 'mirage', { print: 'reverse', from: 202509 }],
  ['reverse-sv-late', 'tiles', { print: 'reverse', from: 202409 }],
  ['reverse-shrouded', 'chains', { print: 'reverse', from: 202408 }],
  ['reverse-sv', 'tiles', { print: 'reverse', from: 202303 }],
  ['reverse-swsh', 'chevron', { print: 'reverse', from: 202002 }],
  ['reverse-sm', 'symbols', { print: 'reverse', from: 201612 }],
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
  ['gold', 'gold', { tag: ['gold'] }], ['gold', 'gold', { rarity: /Hyper Rare|^Gold$/ }],
  ['rainbow', 'prism', { tag: ['rainbow'] }], ['rainbow', 'prism', { rarity: /Rainbow/ }],
  ['radiant', 'crosshatch', { tag: ['radiant'] }], ['radiant', 'crosshatch', { rarity: /Radiant/ }],
  ['vmax', 'etched', { tag: ['vmax', 'vstar'] }],
  ['tera', 'etched', { is: 'tera' }],
  ['shiny-vault', 'etched', { set: /: Shiny Vault$/ }],
  ['shiny-full', 'etched', { part: 'full', tag: ['shiny'], from: 201908, before: 202303 }],
  ['secret-ex-v', 'etched', { part: 'full', rarity: /^Secret Rare$/, from: 201202, before: 202303, name: EX }],
  ['double-rare-ex', 'stars', { part: 'full', subject: 'plain', from: 202303, name: / ex\b/ }],
  ['special-illustration', 'etched', { from: 201104, tag: ['special-illustration-rare'] }],
  ['alt-art', 'etched', { from: 201104, tag: ['alt-art'], part: 'full' }],
  ['amazing', 'etched', { from: 201104, tag: ['amazing'] }],
  ['textured-rares', 'etched', { from: 201104, rarity: /Amazing|Black White|RGB|Futuristic|Mega Attack|Shiny Ultra|ACE SPEC/ }],
  ['full-art', 'etched', { from: 201202, tag: ['full-art'], without: ['illustration-rare'] }],
  ['shining-legends', 'etched', { from: 201702, tag: ['shining'] }],
  // ── the other holos ──
  ['deck-holos', 'cosmos', { version: /deck/i, before: 202303 }], // cracked ice ones say so
  ['black-white-flare', 'tinsel', { set: /^(Black Bolt|White Flare)$/, partNot: 'full' }],
  ['shining-delta', 'rainbow', { subject: 'foil', before: 200704 }], // the Pokémon itself is foil, without dots
  ['legendary-holos', 'starlight', { set: /^Legendary Collection$/ }], // once more, as every scan of them shows
  ['ex-energy', 'rainbow', { tag: BASIC, set: /^(EX )?(Holon Phantoms|Power Keepers)$/ }], // Emerald's have cosmos
  ['prism-star', 'sheen', { rarity: /^Prism Rare$/ }],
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

export const isReverse = c => c.area?.kind === 'reverse' || /reverse/i.test(c.variant) || /-r$/.test(c.id) || !!c.tags?.includes('reverse-holo');
const CHECK = {
  from: (c, v) => (c.d ?? 0) >= v, before: (c, v) => (c.d ?? 0) < v, set: (c, v) => v.test(c.set ?? ''), rarity: (c, v) => v.test(c.rarity ?? ''), version: (c, v) => v.test(c.variant ?? ''), name: (c, v) => v.test(c.name ?? ''), code: (c, v) => v.test(c.no ?? ''),
  tag: (c, v) => v.some(t => c.tags?.includes(t)), without: (c, v) => !v.some(t => c.tags?.includes(t)), print: (c, v) => isReverse(c) === (v === 'reverse'), part: (c, v) => c.area?.kind === v, partNot: (c, v) => c.area?.kind !== v, subject: (c, v) => c.area?.subject === v,
  is: (c, v) => !!c[v], no: (c, v) => v.has(+(/\d+/.exec(c.no)?.[0] ?? 0)),
};
const RULES = KINDS.map(([id, pattern, when]) => [id, pattern, Object.entries(when).map(([k, v]) => [CHECK[k], v])]);
// → [name, pattern] of the card's foil, or null when it has none.
export const kindOf = c => { if (c.area?.kind === 'none') return null; const hit = RULES.find(([, , checks]) => checks.every(([f, v]) => f(c, v))); return hit && [hit[0], hit[1]]; };
