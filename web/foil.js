// Which part of a card is foil, for the moving shine. Works for the catalogue's pockets and for the hand-checked binders'.
//
//   foilOf(card) → { kind, box, edge }
//     none     no foil
//     window   the picture
//     frame    the picture and the outer border. The text is plain
//     reverse  everything but the picture
//     full     everything
//   box   [left, top, right, bottom] of the picture, as fractions of the card, measured from its top left corner
//   edge  the same for the inside of the outer border. The foil of reverse and full stops there; [0, 0, 1, 1] when the border is foil too
//   and, only where the picture isn't a plain rectangle: round, how far its left corners are rounded off, [across, down], and
//   badge, the corner under the small evolution picture, { at, x, y, strip }. Badges need card.stage: "Stage 1", "Stage 2" or "Restored"
//   subject  what's printed in the picture, if somebody has found out: 'plain', not foil, it's printed over opaque white and only what's around it shines, or
//     'foil', the other way round. at: where to look for it, [left, top, right, bottom], the picture or the whole card. Its outline comes from site/masks.json
//   gem      only on Prism Star cards: the rule under the picture, [left, top, right, bottom], and the middle and half the size of the diamond behind the text
//   foilClip(foil) → a CSS clip-path for a layer that covers the whole card
//
// Reads id, name, set, d, type, variant, and sp, img, tags and tera if they're there. card.foil, also optional, overrules what follows from them:
// a printing (n, h, r), a shape (window, frame, reverse, full, or inner: full without the border), a layout from the list below, and the
// picture's box in percent, each of them optional: 'full', 'h', 'evolutions', 'frame 9 10 92 47'. site/foil.json lists the cards that need it.

// In percent, measured on the pictures we show. p: the picture on a Pokémon, t: on a Trainer, s: on a Special Energy.
// e: the inside of the border. b: the evolution badge, and how far down the "Evolves from" line next to it comes.
export const LAYOUTS = {
  wotc: { p: [10.9, 11.8, 89.3, 51.2], t: [9.4, 23.2, 91.8, 55.7], s: [3.6, 14.8, 96.5, 72.6], e: [3.4, 2.6, 96.6, 97] },
  ecard: { p: [10, 12, 96.2, 48.4], t: [9.9, 16.4, 89.8, 50.2], s: [9.2, 9.5, 97, 65.6], e: [3.4, 2.6, 96.6, 97], round: [12, 9] },
  ex: { p: [7.3, 9.4, 92.8, 46.7], t: [9.2, 14.3, 90.5, 48.8], s: [2.7, 9.3, 97.4, 69.1], e: [2.3, 1.7, 97.9, 98.4], b: ['bottom', 16.9, 44] },
  exwide: { p: [9, 10.5, 91, 46.6], t: [9.4, 15, 90.3, 49], s: [3.7, 10.1, 96.6, 68.5], e: [3.7, 2.7, 96.2, 97.5], b: ['bottom', 18, 44] },
  dp: { p: [6.9, 9.4, 93.2, 50.1], t: [9.2, 14.3, 90.7, 49.9], s: [2.7, 8.9, 97.5, 69.1], e: [2.3, 1.7, 97.8, 98.4], b: ['top', 19.4, 17.3, 11.5] },
  hgss: { p: [5.3, 8.9, 94.7, 52.6], t: [7.4, 14.4, 92.4, 53.3], s: [2.6, 8.7, 98, 69.4], e: [2.4, 1.5, 98, 98.6], b: ['top', 18, 10.4, 10.4] },
  hgsswide: { p: [7.3, 10.4, 92.7, 52.2], t: [9.4, 15.8, 90.6, 53], s: [4, 10, 96, 68.5], e: [3.8, 2.8, 95.9, 97.3], b: ['top', 19, 11.8, 11.8] },
  bw: { p: [8.8, 10.4, 91.1, 49.6], t: [10.4, 16.2, 89.6, 51], s: [4.7, 9.8, 95.2, 62.9], e: [3.9, 2.8, 95.8, 97.2], b: ['top', 18.8, 16, 11.4] },
  bwclose: { p: [7, 9.6, 93.1, 49.6], t: [8.3, 15.1, 91.4, 51], s: [2.5, 8.8, 97.5, 63], e: [2.2, 1.6, 97.9, 98.4], b: ['top', 17.5, 15.2, 10.6] },
  evolutions: { p: [11.4, 12.9, 88.2, 52.5], t: [9.8, 23.6, 90.2, 55.8], s: [4.3, 15.4, 95.3, 72], e: [3.8, 2.8, 95.9, 97.3] },
  classic: { p: [11.4, 12.9, 88.2, 52.3], t: [9, 15.5, 91, 52], s: [4.3, 15.4, 95.3, 72.8], e: [3.8, 2.8, 95.9, 97.3] },
  sm: { p: [8.2, 10, 91.9, 47.2], t: [8.1, 14.8, 91.8, 51.7], s: [4.4, 13.8, 95.5, 65.6], e: [3.8, 2.8, 96, 97.3], b: ['top', 17, 18, 11.3] },
  smclose: { p: [6.2, 8.4, 93.7, 47.1], t: [6.1, 13.7, 93.5, 51.6], s: [2.3, 12.8, 97.6, 66], e: [1.5, 1.3, 98.4, 98.8], b: ['top', 16, 16, 9.9] },
  smmid: { p: [6.6, 8.9, 93.5, 47.1], t: [6.4, 13.9, 93.3, 51.7], s: [2.8, 13.1, 97.1, 65.8], e: [1.8, 1.5, 98.2, 98.6], b: ['top', 16.5, 17, 10.6] },
  smhalf: { p: [7.4, 9.9, 92.5, 47.2], t: [7.3, 14.5, 92.3, 51.9], s: [3.6, 13.6, 96.2, 65.7], e: [2.9, 2.7, 96.7, 97.1], b: ['top', 16.2, 17.9, 11.2] },
  swsh: { p: [8.2, 10.1, 91.9, 47.2], t: [8.3, 14.5, 91.8, 51.6], s: [4.3, 13.8, 95.3, 64.4], e: [3.8, 2.8, 95.9, 97.3], b: ['top', 17, 18, 11.5] },
  sv: { p: [8.4, 10.1, 92, 47.2], t: [8.6, 14.5, 91.9, 51.4], s: [4.1, 13.8, 95.9, 63.9], e: [3.8, 2.8, 96.2, 97.4], b: ['top', 18, 18.3, 11.5] },
};
// Crystal type cards are foil under the text too, up to the yellow frame.
LAYOUTS.crystal = { ...LAYOUTS.ecard, e: [10, 2.5, 96.7, 92] };
// The 30th Celebration's reprint of one has gold instead, all around the panel with name and text.
LAYOUTS.ecardgold = { ...LAYOUTS.ecard, e: [12.2, 3.4, 95.3, 90.5] };
const NEWEST = [[202303, 'sv'], [202002, 'swsh'], [201612, 'sm'], [201104, 'bw'], [201002, 'hgss'], [200705, 'dp'], [200306, 'ex'], [200209, 'ecard'], [0, 'wotc']];
// Sets with another layout than others of their time, or with pictures that are cut differently. The third part: only on pictures from there.
const SETS = [
  [/^(Sword & Shield|SWSH Black Star) Promos/, 'swsh'],
  [/^Evolutions$/, 'evolutions'],
  [/^Trading Card Game Classic$/, 'classic'],
  [/^Best of (Promos|Game)$/i, 'wotc'],
  [/^(SM Base Set|Sun & Moon|Guardians Rising|Burning Shadows|Crimson Invasion|Ultra Prism|Forbidden Light|Celestial Storm|SM Trainer Kit.*)$/, 'smclose', 'tcgdex'],
  [/./, 'smclose', /pokemontcg\.io\/sm1\/1[67]\d\.|tcgdex\.net\/en\/sm\/sm1\//], // the basic Energy of 2017, also under Deck Exclusives
  [/^(SM Promos|SM Black Star Promos)$/, 'sm', /tcgdex.*\/SM(1[4-9]|2\d)\d$/],
  [/^(Team Up|SM Promos|SM Black Star Promos)$/, 'smmid', 'tcgdex'],
  [/^Lost Thunder$/, 'smhalf', 'tcgdex'],
  [/^(Black (and|&) White Promos|BW Black Star Promos)$/, 'bwclose', 'tcgdex'],
  [/^(McDonald's Promos 2012|Legendary Treasures: Radiant Collection)$/, 'bwclose'],
  [/^HGSS/, 'hgsswide', 'pokemontcg'],
  [/^(EX )?(Trainer Kit 1|Battle Stadium)/, 'exwide', 'pokemontcg'],
  [/^Kids WB/, 'exwide'],
];
const layoutOf = ({ set = '', d, img, type }) => type === 'Secret Rare' && /^(Aquapolis|Skyridge)$/.test(set) ? 'crystal' : SETS.find(([name, , from]) => name.test(set) && (!from || img?.match(from)))?.[1] ?? NEWEST.find(([from]) => d >= from)[1];

// Rarities, and the binders' names for them, that are foil from edge to edge.
const FULL = /^(Illustration|Special Illustration|Hyper|Mega Hyper|Double|Rainbow|Shiny Ultra|Black White|RGB|Futuristic|Mega Attack|ACE SPEC) Rare$|^(IR|SIR|AR|V|GX|VMAX|VSTAR|LEGEND|BREAK|Shiny GX|Gold|Full Art|Alt Art|Full-art promo|Trainer Gallery)$/;
// The same by name. V came with Sword & Shield, and "ex" is one of them since Scarlet & Violet.
const whole = ({ name, d }) => (d >= 201104 && /\b(EX|BREAK)\b/.test(name)) || (d >= 201612 && /\bGX\b/.test(name)) || (d >= 201911 && /\bV(MAX|STAR|-UNION)?\b(?! Guard)/.test(name))
  || (d >= 202303 && / ex\b/.test(name)) || (d >= 201002 && d < 201104 && /\blegend\b(?! box)/i.test(name));
const ENERGY = /(^| )Energy( [A-Z]{2,4})?( Prism Star)?( \S*\d\S*)*$/; // not "Energy Switch"
const BASIC_ENERGY = /^(Basic )?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy\b/;

// n: no foil, h: Holofoil, r: Reverse Holofoil. A pocket's id ends with it. The binders say it in words.
function printing({ id, name, set, d, type, variant = '' }) {
  if (/\b(Ball|Energy|Symbol|Rocket) pattern\b|reverse/i.test(variant)) return 'r'; // TCGplayer lists the ball patterns as Holofoil
  if (/\bnon-holo\b/i.test(variant)) return 'n';
  const code = /^\d+-(1h|uh|\w)$/.exec(id)?.[1];
  if (code) return code === 'r' ? 'r' : code.endsWith('h') || (whole({ name, d }) && !/^(Common|Uncommon)$/.test(type)) ? 'h' : 'n';
  if (/\bholo\b/i.test(variant)) return 'h';
  if (/^(Normal|Deck exclusive)$/.test(variant)) return 'n';
  if (type === 'Reverse Holo') return 'r';
  if (!variant && ((d >= 202303 && type === 'Rare') || set === '30th Celebration')) return 'h'; // no plain ones are printed
  // Not listed, so by rarity. The promos TCGplayer has no price for are mostly plain Trainers for tournament winners.
  return /^(Common|Uncommon|Rare|Regular|Unconfirmed|)$/.test(type ?? '') || (type === 'Promo' && /^\d+$/.test(id)) ? 'n' : 'h';
}

const AMAZING = [5, 5.5, 95, 53]; // the splash of colour that runs over the frame
// Prism Star cards have a smaller picture, with their rule below it. In the measures of sm, for every other cut stretched to its border.
const PRISM = { p: [11.1, 11.9, 88.9, 43.6], t: [10.7, 15.1, 88.7, 45.4], s: [8.3, 15.3, 91.1, 57.6] };
const RULE = [6.8, 43.6, 93, 50.6], DIAMOND = [27, 50.9, 72.9, 96.7]; // measured on Pokémon of Lost Thunder; on Trainers they sit as much lower as the picture ends lower
const fitted = (box, from, to) => box.map((v, i) => { const a = i % 2; return to[a] + (v - from[a]) * (to[a + 2] - to[a]) / (from[a + 2] - from[a]); });
const ALL = [0, 0, 1, 1], SHAPES = ['window', 'frame', 'reverse', 'full', 'inner'];
const share = list => list.map(x => +(x / 100).toFixed(4));

// Is the Pokémon foil, or what's around it? Seen on scans and photos of real cards, and told by collectors (elitefourum.com: threads 16005 and 58382 for the reverse holos
// of 2004 to 2007, 39762 for δ, 48038 for δ Gold Stars; bleedingcool.com's Holographic History for the others). Kinds nobody has shown stay as they are: all of it shines.
function subjectOf({ name, set = '', d, type = '', variant = '', sp, tags = [], tera }, how, kind, own) {
  const full = tags.includes('full-art') || tags.includes('alt-art'), reprint = set === '30th Celebration Classic Collection'; // plain, as photos of Charizard, Pikachu & Zekrom GX and Lugia show
  if (kind === 'none' || kind === 'reverse') return;
  if (BASIC_ENERGY.test(name)) return how === 'h' && /^(Scarlet & Violet Energies|(EX )?(Emerald|Holon Phantoms|Power Keepers))$/.test(set) ? { subject: 'plain' } : undefined; // the ball with the symbol
  if (type === 'Radiant Rare') return { subject: 'foil' }; // and the text around the picture is foil too
  if (d >= 201710 && /^Shining /.test(name) && /^(Shining Legends|SM )/.test(set)) return { subject: 'foil' };
  if (/^Neo Destiny$/.test(set) && type === 'Secret Rare') return { subject: 'foil' }; // not yet in Neo Revelation
  // Delta Species: the Pokémon on holos and Gold Stars, on reverse holos of Delta Species and Holon Phantoms only if the card is a holo too, and on every one from Crystal Guardians on.
  if (/δ/.test(name) && /^(EX )?(Delta Species|Holon Phantoms|Crystal Guardians|Dragon Frontiers)$/.test(set)) return /^(Holo|Ultra) Rare$/.test(type) || (how === 'r' && /Crystal|Dragon/.test(set)) ? { subject: 'foil' } : how === 'r' ? { subject: 'plain' } : undefined;
  if (sp?.length === 0 && d >= 201001 && !reprint) return; // Trainers of later times: no photo
  if (/\bBREAK\b/.test(name)) return { subject: 'plain', at: ALL };
  if (own === 'inner' && how === 'h' && d >= 201502 && d < 201509 && /^(Holo Rare|Rare|Promo)$/.test(type)) return { subject: 'plain', at: [.03, .1, .97, .56] }; // Ancient Traits: the picture goes on behind the text
  if (kind === 'full' && !/\bRC\d/.test(name) && !(type === 'Secret Rare' && d < 200306)) {
    // The usual ones of Pokémon-EX, GX, V, VSTAR and ex. Full art is textured foil all over, and so are VMAX and Tera cards.
    if (reprint && sp?.length === 0) return { subject: 'plain', at: [0, .04, 1, .97] };
    if (reprint ? /\bLEGEND\b/i.test(name) : full || tera || tags.includes('gold') || !whole({ name, d }) || !/^(Ultra Rare|Double Rare|Promo|EX|GX|V|VSTAR)$/.test(type) || /\b(VMAX|V-UNION|legend)\b/i.test(name)) return;
    // On EX and ex the text has a field of its own, which is foil. On GX and V the picture goes on behind it, and the outline ends softly there.
    return { subject: 'plain', at: /\bEX\b/.test(name) ? [0, .06, 1, .53] : /\bex\b/.test(name) ? [0, .06, 1, .495] : [0, .07, 1, .57] };
  }
  return { subject: 'plain' };
}

const foilBorder = d => d >= 200205 && d < 200406; // reverse holos from Legendary Collection to Team Magma vs Team Aqua

// 'inner' is full up to the border.
function shapeOf(card, how, key) {
  const { name, d, type } = card;
  // Until 2011 there was a Special Darkness and Metal Energy too, with a text.
  if (BASIC_ENERGY.test(name) && !(d < 201104 && /Darkness|Metal/.test(name) && /Uncommon|Rare/.test(type))) return key === 'sv' || (how === 'r' && foilBorder(d)) ? 'full' : 'inner';
  if (how === 'r') {
    if (d < 200406 || d >= 200705) return 'reverse';
    return type === 'Holo Rare' && /δ/.test(name) ? 'frame' : 'window'; // from Hidden Legends to Power Keepers the foil is in the picture
  }
  if (type === 'Secret Rare' && d >= 201104 && d < 201611 && !(card.sp?.length === 0) && !whole(card)) return d < 201211 ? 'window' : 'frame'; // shiny Pokémon, since Boundaries Crossed with a gold border
  if (FULL.test(type) || (d >= 202612 && / Rare$/.test(type) && !/^(Holo|Shiny|Pikachu|Radiant|Amazing|Prism|Shiny Holo) Rare$/.test(type)) || whole(card) || (d >= 201104 && /^(Ultra|Secret) Rare$/.test(type))) return 'full';
  if (type === 'Shiny Holo Rare' && card.sp?.length === 0) return 'full'; // Hidden Fates' full-art Supporters
  if (type === 'Radiant Rare' || key === 'crystal' || /\bRC\d/.test(name)) return 'inner';
  if (key === 'sv') return 'frame'; // the silver border is foil
  if (/ LV\.? ?X\b/i.test(name) || /^(Prime|Rare Ace)$/.test(type)) return 'frame';
  if (d >= 200306 && d < 200705 && (/ ex\b/.test(name) || type === 'EX' || (/δ/.test(name) && type === 'Holo Rare'))) return 'frame';
  if (/^SL\d/.test(card.no) || (d >= 201002 && d < 201104 && /\bSL\d+$/.test(name))) return 'frame'; // Call of Legends' shiny ones: foil borders like Prime cards
  if (d >= 201002 && d < 201104 && type === 'Ultra Rare') return /^Alph Lithograph/.test(name) ? 'full' : 'frame';
  return 'window';
}

export function foilOf(card) {
  const own = card.foil?.match(/\S+/g) ?? [], box = own.filter(x => x >= 0).map(Number), key = own.find(x => LAYOUTS[x]) ?? layoutOf(card), layout = LAYOUTS[key];
  const how = own.find(x => /^[nhr]$/.test(x)) ?? printing(card), shape = how === 'n' ? 'none' : own.find(x => SHAPES.includes(x)) ?? shapeOf(card, how, key);
  const part = card.sp?.length > 0 || !ENERGY.test(card.name) ? card.sp?.length === 0 ? 't' : 'p' : 's';
  // The border is foil too on full cards, and on reverse cards before 2004 and since 2023.
  const bare = shape === 'full' || (shape === 'reverse' && (key === 'sv' || foilBorder(card.d)));
  const foil = { kind: shape === 'inner' ? 'full' : shape, box: share(box.length ? box : card.type === 'Amazing Rare' ? AMAZING : card.type === 'Prism Rare' ? fitted(PRISM[part], LAYOUTS.sm.e, layout.e) : layout[part]), edge: bare ? ALL : share(layout.e) };
  if (card.type === 'Prism Rare' && shape === 'window') { const down = foil.box[3] - share(fitted(PRISM.p, LAYOUTS.sm.e, layout.e))[3], [a, b] = [RULE, DIAMOND].map(x => share(fitted(x, LAYOUTS.smhalf.e, layout.e))); foil.gem = [a[0], a[1] + down, a[2], a[3] + down, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2]; }
  const who = subjectOf(card, how, foil.kind, shape); if (who) Object.assign(foil, { at: foil.box, ...who });
  if (layout.round && part !== 's' && !box.length) foil.round = share(layout.round);
  if (layout.b && part === 'p' && !box.length && !/^(Amazing|Prism) Rare$/.test(card.type) && /[12]|^Restored$/.test(card.stage)) { const [at, ...rest] = layout.b, [x, y, strip] = share(rest); foil.badge = { at, x, y, strip }; }
  return foil;
}

const around = ([l, t, r, b]) => [[l, t], [r, t], [r, b], [l, b], [l, t]];

// The outline of the picture.
function picture({ box: [l, t, r, b], round, badge }) {
  if (round) { const [x, y] = round; return [[l + x, t], [r, t], [r, b], [l + x, b], [l + x * 0.3, b - y * 0.3], [l, b - y], [l, t + y], [l + x * 0.3, t + y * 0.3], [l + x, t]]; }
  if (!badge) return around([l, t, r, b]);
  const { at, x, y, strip } = badge, bevel = 0.025;
  if (at === 'bottom') return [[l, t], [r, t], [r, b], [x, b], [x - bevel, y], [l, y], [l, t]];
  if (y <= strip) return [[l, strip], [0.62, strip], [0.65, t], [r, t], [r, b], [l, b], [l, strip]]; // the badge is higher up, only its line covers the picture
  return [[l, y], [x - bevel, y], [x, y - bevel], [x, strip], [0.62, strip], [0.65, t], [r, t], [r, b], [l, b], [l, y]];
}

export function foilClip(foil) {
  const { kind, edge } = foil, outer = around(ALL), shape = lists => `polygon(${lists.length > 1 ? 'evenodd,' : ''}${lists.flatMap((p, i) => i ? [...p, lists[0][0]] : p).map(([x, y]) => `${+(x * 100).toFixed(2)}% ${+(y * 100).toFixed(2)}%`).join(',')})`;
  if (kind === 'none') return 'inset(100%)';
  if (kind === 'full') return shape([around(edge)]);
  if (kind === 'window') return shape([picture(foil)]);
  if (kind === 'reverse') return shape([around(edge), picture(foil)]);
  return shape([outer, around(edge), picture(foil)]);
}
