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
//   through  how much of the foil the subject lets through where that's more than usual: 1 none, up to 1.5
//   gem      on Pokémon LV.X only the rule at the foot, [left, top, right, bottom], and on XY's Trainers the bar there. On Prism Star cards: the rule under the picture, [left, top, right, bottom], and the middle and half the size of the diamond behind the text. On holos with an Ancient Trait: the corner of the picture behind the HP, and how far its left side leans (the last number)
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
  evolutions: { p: [11.4, 12.9, 88.2, 52.5], t: [9.8, 23.6, 90.2, 55.8], s: [4, 15.2, 95.9, 97.1], e: [3.8, 2.8, 95.9, 97.3] },
  classic: { p: [11.4, 12.9, 88.2, 52.3], t: [9, 15.5, 91, 52], s: [4.3, 15.4, 95.3, 72.8], e: [3.8, 2.8, 95.9, 97.3] },
  sm: { p: [8.2, 10, 91.9, 47.2], t: [8.1, 14.8, 91.8, 51.7], s: [4.4, 13.8, 95.5, 65.6], e: [3.8, 2.8, 96, 97.3], b: ['top', 17, 18, 11.3] },
  smclose: { p: [6.2, 8.4, 93.7, 47.1], t: [6.1, 13.7, 93.5, 51.6], s: [2.3, 12.8, 97.6, 66], e: [1.5, 1.3, 98.4, 98.8], b: ['top', 16, 16, 9.9] },
  smmid: { p: [6.6, 8.9, 93.5, 47.1], t: [6.4, 13.9, 93.3, 51.7], s: [2.8, 13.1, 97.1, 65.8], e: [1.8, 1.5, 98.2, 98.6], b: ['top', 16.5, 17, 10.6] },
  smhalf: { p: [7.4, 9.9, 92.5, 47.2], t: [7.3, 14.5, 92.3, 51.9], s: [3.6, 13.6, 96.2, 65.7], e: [2.9, 2.7, 96.7, 97.1], b: ['top', 16.2, 17.9, 11.2] },
  swsh: { p: [8.2, 10.1, 91.9, 47.2], t: [8.3, 14.5, 91.8, 51.6], s: [4.3, 13.8, 95.3, 64.4], e: [3.8, 2.8, 95.9, 97.3], b: ['top', 17, 18, 11.5] },
  sv: { p: [8.4, 10.1, 92, 47.2], t: [8.6, 14.5, 91.9, 51.4], s: [4.1, 13.8, 95.9, 63.9], e: [3.8, 2.8, 96.2, 97.4], b: ['top', 18, 18.3, 11.5], disc: [10.3, 11.66, 8.1] }, // disc: the badge is round, its middle and radius (in parts of the width)
};
// On reverse holos of 2007 to 2016 the frame around a Pokémon's picture and the bar under it are printed solid, without foil (photos of Piplup and Scyther, Majestic Dawn, Drilbur, Dark Explorers, Articuno, Roaring Skies), and the golden ones of Evolutions (photos of Charmander 9 and Pikachu 35).
const FRAMED = { dp: [4.3, 8.6, 95.2, 53.2], hgss: [3.2, 8.2, 97, 55.4], hgsswide: [5.2, 9.8, 95, 54.9], bw: [7.4, 10, 92.5, 52.2], bwclose: [5.6, 9.2, 94.5, 52.2], evolutions: [9.3, 12.9, 90.3, 54.2] };
// The same on Trainers of 2011 to 2019: the gray frame is flat, the stripes beside it are foil (scans of Frozen City 100, Enhanced Hammer 94, Tierno 107 and Will 208).
const FRAMED_T = { bw: [7.5, 16.2, 92.3, 52], sm: [7.1, 13.8, 92.8, 52.6] };
// The rule at the foot of a Pokémon LV.X, foil like the border (scan of Infernape LV.X, photo of Leafeon LV.X).
const LEVELUP = [5.6, 82.2, 94, 88.4];
// The colored bar with the rule at the foot of a Trainer. On the holo ones of XY it's foil like the picture (scans of Gengar Spirit Link, Trainers' Mail, Delinquent and Professor Sycamore), on the ACE SPEC of Black & White it's flat (scans of two).
const RULEBAR = [10.4, 86.5, 90.2, 93];
const TRAITS = /^XY(39|46|49|5[7-9]|60|9[23])$/; // the promos with an Ancient Trait
// The upper halves of the LEGEND cards, by number. Undaunted's 90 is a lower one.
const UPPER = ({ name, set }) => /\b(87|89|90|92|94|99|101|111|113)$/.test(name) && !(set === 'Undaunted' && /90$/.test(name));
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
  [/^League & Championship/, 'bw', /\/en\/xy\//], // Energy of 2011, shown with pictures from XY
  [/^(EX )?(Trainer Kit 1|Battle Stadium)/, 'exwide', 'pokemontcg'],
  [/^Kids WB/, 'exwide'],
];
const layoutOf = ({ set = '', d, img, type }) => type === 'Secret Rare' && /^(Aquapolis|Skyridge)$/.test(set) ? 'crystal' : SETS.find(([name, , from]) => name.test(set) && (!from || img?.match(from)))?.[1] ?? NEWEST.find(([from]) => d >= from)[1];

// Rarities, and the binders' names for them, that are foil from edge to edge.
const FULL = /^(Illustration|Special Illustration|Hyper|Mega Hyper|Double|Rainbow|Shiny Ultra|Black White|RGB|Futuristic|Mega Attack|ACE SPEC) Rare$|^(IR|SIR|AR|V|GX|VMAX|VSTAR|LEGEND|BREAK|Shiny GX|Gold|Full Art|Alt Art|Full-art promo|Trainer Gallery)$/;
// The same by name. V came with Sword & Shield, and "ex" is one of them since Scarlet & Violet.
const whole = ({ name, d }) => (d >= 201104 && /\b(EX|BREAK)\b/.test(name)) || (d >= 201612 && /\bGX\b/.test(name)) || (d >= 201911 && /\bV(MAX|STAR|-UNION)?\b(?! Guard)/.test(name))
  || (d >= 202303 && / ex\b/.test(name)) || (d >= 201002 && d < 201104 && /\blegend\b(?! box)/i.test(name));
// Trainers and Special Energy of Sword & Shield, reverse: no foil above the picture or beside it, and on Energy none in the bar with the number either (photo of Professor Laventon 162, elitefourum.com, topic 46115; scan of Aurora Energy 186). Those of the great
// championships have another foil, and nobody has shown whether its name is flat too.
const LOWER = { t: [0, 0, 100, 52.2], s: [0, 0, 100, 64.7] }, ABOVE = ({ d, variant = '' }) => d >= 202002 && d < 202303 && !/(America|Oceania|Europe|International|World)/.test(variant);
const ENERGY = /(^| )Energy( [A-Z]{2,4})?( Prism Star)?( \S*\d\S*)*$/; // not "Energy Switch"
const BASIC_ENERGY = /^(Basic )?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy\b/;

// n: no foil, h: Holofoil, r: Reverse Holofoil. A pocket's id ends with it. The binders say it in words.
function printing({ id, name, set, d, type, variant = '' }) {
  if (/\b(Ball|Energy|Symbol|Rocket) pattern\b|reverse/i.test(variant)) return 'r'; // TCGplayer lists the ball patterns as Holofoil
  if (/\bnon-holo\b/i.test(variant)) return 'n';
  if (d >= 202303 && /\bcosmos holo\b/i.test(variant)) return 'h'; // TCGplayer also lists some as Normal or Reverse Holofoil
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
// Basic Energy since Sword & Shield: foil only in the picture; the border, both bars, the white field with the name and the ball are flat. So on all ten that somebody has shown: 151 (photos of all eight, elitefourum.com, topic 43848), and on
// magicmadhouse.co.uk Prize Packs in both designs, Champion's Path, Crown Zenith 158, Shrouded Fable, White Flare, Cracked Ice, and the plain ones of 2024 and 2025. The others are taken to be alike. The letters in the bar on top shine too; only the
// hexagons of Shrouded Fable draw them (foilart.js, chains, which finds the parts by itself). Golden and futuristic ones are foil all over.
const ENERGY_NOW = ({ name, set, d, type, variant = '' }) => d >= 202002 && BASIC_ENERGY.test(name) && (/^(Common|Promo)$/.test(type) || set === 'Crown Zenith' && type === 'Ultra Rare') && !(set === 'Scarlet & Violet Energies' && /reverse/i.test(variant) && / [1-8]$/.test(name)), ENERGY_BOX = name => /^Basic /.test(name) ? [3.9, 13.6, 96, 92.5] : [3.9, 6.8, 95.8, 93]; // since 2023, before

// Energy from the League, 2002: foil only under the bar with the name, and the ball is flat (photos of all six, poke-collect.com).
const ENERGY_LEAGUE = ({ name, set = '', d }) => /^League & Championship/.test(set) && d < 200300 && BASIC_ENERGY.test(name) ? [5, 16, 94.8, 95.9] : null;

const ALL = [0, 0, 1, 1], SHAPES = ['window', 'frame', 'reverse', 'full', 'inner'];
const share = list => list.map(x => +(x / 100).toFixed(4));

// Is the Pokémon foil, or what's around it? Seen on scans and photos of real cards, and told by collectors (elitefourum.com: threads 16005 and 58382 for the reverse holos
// of 2004 to 2007, 39762 for δ, 48038 for δ Gold Stars; bleedingcool.com's Holographic History for the others). Kinds nobody has shown stay as they are: all of it shines.
const BALL = [.2, .3, .8, .76], LOW = [.15, .4, .85, .9], DOWN = [.2, .4, .8, .86]; // around the ball on basic Energy: since Sun & Moon in the middle, before that further down, and so again on the reverse ones of Black Bolt and White Flare
// Until 2011 there was a Special Darkness and Metal Energy too, with a text.
const SPECIAL_DM = ({ name, d, type }) => d < 201104 && /Darkness|Metal/.test(name) && /Uncommon|Rare/.test(type);
function subjectOf({ name, set = '', d, type = '', variant = '', sp, tags = [], tera, pid }, how, kind, own) {
  const full = tags.includes('full-art') || tags.includes('alt-art'), reprint = set === '30th Celebration Classic Collection'; // plain, as photos of Charizard, Pikachu & Zekrom GX and Lugia show
  if (kind === 'none' || kind === 'reverse') return;
  if (type === 'Shiny Rare') return; // Paldean Fates: Pikachu 131 shines like what's around it (photo)
  if (+pid === 610383) tera = false; // Pikachu ex 28 of Prismatic Evolutions isn't a Tera card, though the lists say so (photo)
  if (d >= 202303 && !tera && sp?.length && (/^(Illustration|Special Illustration|Ultra) Rare$/.test(type) || (type === 'Promo' && full && !(set === 'Mega Evolution Promos' && / 3[23]$/.test(name))))) return { subject: 'plain', at: ALL }; // photos of Absol 214, Mega Absol 180 and Pikachu 88: only what's around them is foil. Mega Gardevoir and Mega Lucario with their attack in large Japanese letters are printed like the Mega Attack Rares: foil all over (scan of Mega Gengar 269)
  // Energy: the ball with its symbol is printed flat, only what's around it is foil. Photos: the League's of 2009, Unseen Forces, 151; scans: Emerald; the others by analogy. On those of 2009 to 2011 and of
  // the EX series the pattern itself leaves it out (foilfx.js). Gold and textured ones are foil all over.
  if (BASIC_ENERGY.test(name) && !SPECIAL_DM({ name, d, type })) return ENERGY_NOW({ name, set, d, type, variant }) ? { subject: 'plain', at: set === 'Scarlet & Violet Energies' && / (1[7-9]|2[0-4])$/.test(name) ? DOWN : BALL } : how === 'h' && (d < 200900 || d >= 201200) && /^(Common|Promo|Classic Collection)$/.test(type) ? { subject: 'plain', at: d >= 201612 && set !== 'Trading Card Game Classic' ? BALL : LOW } : undefined;
  if (type === 'Radiant Rare' || (/^Radiant /.test(name) && d >= 202205 && d < 202303)) return { subject: 'foil' }; // and the text around the picture is foil too
  if (d >= 201710 && /^Shining /.test(name) && /^(Shining Legends|SM )/.test(set)) return { subject: 'foil' };
  if (type === 'Secret Rare' && /^(Black & White|Noble Victories)$/.test(set)) return { subject: 'foil' }; // Pikachu 115 and Meowth 102 (photos of both)
  if (type === 'Secret Rare' && sp?.length && /^(Next Destinies|Dark Explorers|Dragons Exalted)$/.test(set) && !whole({ name, d })) return { subject: 'plain', through: 1.5 }; // Emboar 100 is foil itself, but smooth: only behind it are ridges (photos)
  if (/^Neo Destiny$/.test(set) && type === 'Secret Rare') return { subject: 'foil' }; // not yet in Neo Revelation
  if (/δ/.test(name) && set === 'Sword & Shield Promos') return { subject: 'foil' }; // Mimikyu δ from the Celebrations chest: large cosmos discs on Mimikyu and on the golden border (photo)
  // Delta Species: the Pokémon on holos and Gold Stars, and on every reverse holo, except in Holon Phantoms: there only if the card is a holo too. (In Delta Species also on rares and uncommons: photo of Mightyena 24, topic 58382, and scan of Shelgon 53, topic 50653.)
  if (/δ/.test(name) && /^(EX )?(Delta Species|Holon Phantoms|Crystal Guardians|Dragon Frontiers)$/.test(set)) return /^((Holo|Ultra) Rare|Gold Star)$/.test(type) || (how === 'r' && /Crystal|Dragon|Delta Species/.test(set)) ? { subject: 'foil' } : how === 'r' ? { subject: 'plain' } : undefined;
  if (sp?.length === 0 && d >= 202001 && d < 202303 && kind === 'window' && !ENERGY.test(name)) return { subject: 'plain' }; // photos of Professor's Research and Boss's Orders from Brilliant Stars
  if (sp?.length === 0 && d >= 201001 && !reprint && !(how === 'h' && /^(window|frame)$/.test(kind) && ENERGY.test(name))) return; // Trainers of later times: no photo
  if (/^Jirachi XY67A/i.test(name) || (set === 'Cosmic Eclipse' && type === 'Secret Rare' && !whole({ name, d }))) return { subject: 'plain', at: ALL }; // scans of both: the figures are flat, also Pikachu's and Red's
  if (/metal/i.test(variant) && set === 'Miscellaneous Cards & Products') return { subject: 'plain', at: [.10, .11, .90, .56] }; // gilded metal: the Pokémon is painted on
  if (/^SM Promos$/.test(set) && /\bSM191\b/.test(name)) return; // Mewtwo & Mew GX: textured all over
  if (/^XY Promos$/.test(set) && /\bXY12[56]\b/.test(name)) return { subject: 'plain', through: 1.5, at: ALL }; // Mewtwo EX and Mew EX of one box: foil all over, but another texture behind the Pokémon (scan of Mew)
  if (/\bBREAK\b/.test(name)) return { subject: 'plain', at: ALL };
  if ((/^XY Promos$/.test(set) && own === 'inner' && !/\bXY(39|46|60)\b/.test(name) && !whole({ name, d })) || (/^Double Crisis$/.test(set) && /\bEX\b/.test(name))) return { subject: 'plain', at: ALL }; // the picture fills the card, and so does the Pokémon (scans of Mew XY110 and Dialga XY77)
  if (own === 'inner' && how === 'h' && d >= 201502 && d < 201509 && /^(Holo Rare|Rare|Promo)$/.test(type)) return { subject: 'plain', at: [.03, .1, .97, .56] }; // Ancient Traits: the picture goes on behind the text
  if (own === 'inner' && d < 200703 && / (Star\b|★)/.test(name)) return { subject: 'plain' }; // Gold Stars without δ
  if (/^Legendary Treasures: Radiant/.test(set)) return; // the flakes run over the Pokémon too: Pikachu RC7, Mew EX RC24
  if (d >= 201002 && d < 201104 && /\blegend\b(?! box)/i.test(name)) return { subject: 'plain', at: ALL };
  if (kind === 'full' && !/\bRC\d/.test(name) && !(type === 'Secret Rare' && d < 200306)) {
    // The usual ones of Pokémon-EX, GX, V, VSTAR and ex. Full art is textured foil all over, and so are VMAX and Tera cards.
    if (reprint && sp?.length === 0) return { subject: 'plain', at: [0, .04, 1, .97] };
    // The secret Megas of 2014 are the regular ones again, only with golden bars.
    const again = type === 'Secret Rare' && d < 201502 && /^M .+\bEX\b/.test(name);
    if (reprint ? /\bLEGEND\b/i.test(name) : full || tera || tags.includes('gold') || !whole({ name, d }) || (!again && !/^(Ultra Rare|Double Rare|Promo|EX|GX|V|VSTAR)$/.test(type)) || /\b(VMAX|V-UNION|legend)\b/i.test(name)) return;
    // On EX and ex the text has a field of its own, which is foil. On GX and V the picture goes on behind it, and the outline ends softly there.
    return { subject: 'plain', at: /\bEX\b/.test(name) ? [0, .06, 1, .53] : /\bex\b/.test(name) ? [0, .06, 1, .495] : [0, .07, 1, .57] };
  }
  return { subject: 'plain' };
}

// Reverse holos of Legendary Collection, and of the EX series up to Team Magma vs Team Aqua. Not those between: on e-Reader cards the panel is foil and the yellow around it isn't (photos of a binder of Expedition, elitefourum.com, topic 39896), and Best of Game's have a yellow border too (scans).
const foilBorder = d => (d >= 200205 && d < 200209) || (d >= 200306 && d < 200406);

// 'inner' is full up to the border.
function shapeOf(card, how, key) {
  const { name, set, d, type } = card;
  if (/^Victory Cup\b/.test(name)) return 'reverse'; // foil everywhere but in the picture (photo of a graded BW30)
  if (BASIC_ENERGY.test(name) && !SPECIAL_DM(card)) return ENERGY_NOW(card) || ENERGY_LEAGUE(card) ? 'window' : key === 'sv' || (how === 'r' && foilBorder(d)) ? 'full' : 'inner';
  if (how === 'r') {
    if (key === 'evolutions' && ENERGY.test(name)) return 'window'; // its picture goes down behind the text, and is foil (photos of three Double Colorless Energy 90)
    if (d < 200406 || d >= 200705) return 'reverse';
    return type === 'Holo Rare' && /δ/.test(name) ? 'frame' : 'window'; // from Hidden Legends to Power Keepers the foil is in the picture
  }
  if (/^Jirachi XY67A/i.test(name)) return 'inner'; // its silver border is flat (scan)
  if (type === 'Secret Rare' && set === 'Cosmic Eclipse' && !whole(card) && card.sp?.length) return 'inner'; // Pokémon with their Trainers: the yellow border is flat (photo of Pikachu 241)
  if (type === 'Secret Rare' && d >= 201104 && d < 201611 && !(card.sp?.length === 0) && !whole(card)) return /^Meowth 102/.test(name) && set === 'Noble Victories' ? 'inner' : d < 201211 ? 'window' : d < 201401 ? 'full' : 'frame'; // shiny Pokémon, since Boundaries Crossed with a gold border, and grooved all over (scan of Charizard 136)
  if (d >= 201002 && d < 201104 && /\blegend\b(?! box)/i.test(name)) return 'inner'; // LEGEND cards: picture and text are foil, the golden border isn't (photos of both halves of Lugia)
  if (d === 201311 && /\bRC\d/.test(name)) return 'full'; // the Radiant Collection of Legendary Treasures: also the yellow border (photos of Growlithe RC4 and Pikachu RC7)
  if (/metal/i.test(card.variant ?? '') && card.set === 'Miscellaneous Cards & Products') return 'full'; // all of gilded metal, the border polished (photo of Charizard)
  // Trainer and Galarian Gallery without V, Pikachu 5 of Celebrations, Pikachu 160 of Crown Zenith: the yellow border is flat (photos of a dozen)
  if (d >= 202001 && d < 202303 && how === 'h' && card.sp?.length > 0 && !whole(card) && !card.tags?.includes('gold') && (/^(Ultra|Secret) Rare$/.test(type) || (type === 'Promo' && card.tags?.includes('full-art')))) return 'inner';
  if (d >= 202303 && type === 'Illustration Rare') return 'inner'; // their gray border is printed, the foil is in the picture (photos of Pikachu 173 of 151 and promo 88)
  if (FULL.test(type) || (d >= 202612 && / Rare$/.test(type) && !/^(Holo|Shiny|Pikachu|Radiant|Amazing|Prism|Shiny Holo) Rare$/.test(type)) || whole(card) || (d >= 201104 && /^(Ultra|Secret) Rare$/.test(type))) return 'full';
  if (type === 'Shiny Holo Rare' && card.sp?.length === 0) return 'full'; // Hidden Fates' full-art Supporters
  if (type === 'Radiant Rare' || (/^Radiant /.test(name) && d >= 202205 && d < 202303) || key === 'crystal' || /\bRC\d/.test(name)) return 'inner';
  if (key === 'sv') return 'frame'; // the silver border is foil
  if (how === 'h' && d >= 202002 && card.sp?.length === 0 && ENERGY.test(name) && /^Play! Pok/.test(card.variant ?? '') && !/cosmos/i.test(card.variant)) return 'reverse'; // Special Energy of the first two Prize Packs: only the field with the text (scan of Aurora Energy 186)
  if (/ LV\.? ?X\b/i.test(name) || /^(Prime|Rare Ace)$/.test(type)) return 'frame';
  if (d >= 200411 && d < 200703 && (type === 'Gold Star' || (type === 'Ultra Rare' && / Star\b/.test(name)))) return 'inner'; // Gold Stars: foil under the text too, the border is plain yellow (scans of Raikou, Rayquaza and Latias; photos of Charizard, elitefourum.com, topic 48038)
  if (d >= 200306 && d < 200705 && (/ ex\b/.test(name) || type === 'EX' || (/δ/.test(name) && type === 'Holo Rare'))) return 'frame';
  if (/^SL\d/.test(card.no) || (d >= 201002 && d < 201104 && /\bSL\d+$/.test(name))) return 'frame'; // Call of Legends' shiny ones: foil borders like Prime cards
  if (d >= 201002 && d < 201104 && type === 'Ultra Rare') return /^Alph Lithograph/.test(name) ? 'full' : 'frame';
  return 'window';
}

export function foilOf(card) {
  const own = card.foil?.match(/\S+/g) ?? [], box = own.filter(x => x >= 0).map(Number), key = own.find(x => LAYOUTS[x]) ?? layoutOf(card), layout = LAYOUTS[key];
  const how = own.find(x => /^[nhr]$/.test(x)) ?? printing(card), shape = how === 'n' ? 'none' : own.find(x => SHAPES.includes(x)) ?? shapeOf(card, how, key);
  const part = card.sp?.length > 0 || !ENERGY.test(card.name) ? card.sp?.length === 0 ? 't' : 'p' : 's';
  // The border is foil too on full cards, and on reverse cards before 2004.
  const bare = shape === 'full' || (shape === 'reverse' && foilBorder(card.d)); // since 2023 a reverse holo's border is gray print, not foil (photos from Paldea Evolved to Ascended Heroes, and The Pokémon Company's own animation)
  const foil = { kind: shape === 'inner' ? 'full' : shape, box: share(box.length ? box : ENERGY_NOW(card) ? ENERGY_BOX(card.name) : ENERGY_LEAGUE(card) ? ENERGY_LEAGUE(card) : card.type === 'Amazing Rare' ? AMAZING : card.type === 'Prism Rare' ? fitted(PRISM[part], LAYOUTS.sm.e, layout.e) : shape === 'reverse' && (part === 'p' ? FRAMED[key] : part === 't' && FRAMED_T[key.slice(0, 2)] ? fitted(FRAMED_T[key.slice(0, 2)], LAYOUTS[key.slice(0, 2)].e, layout.e) : key === 'swsh' && ABOVE(card) && LOWER[part]) || layout[part]), edge: bare ? ALL : share(key === 'ecard' && how === 'r' ? LAYOUTS.crystal.e : layout.e) }; // e-Reader reverse holos: foil up to the yellow frame, like crystal cards
  if (/ LV\.? ?X\b/i.test(card.name) && (shape === 'frame' && key === 'dp' || key === 'swsh')) foil.gem = share(key === 'dp' ? LEVELUP : [7.6, 81.8, 92.4, 87.4]); // Zacian SWSH135, whose silver border is flat
  if (how === 'h' && shape === 'window' && part === 't' && card.d >= 201311 && /^bw/.test(key)) foil.gem = [...share(fitted(RULEBAR, LAYOUTS.bw.e, layout.e)), -9, -9, 2, 2]; // the 2: its letters are dark
  foil.how = how; if (part === 's' && foil.kind === 'reverse' && key === 'swsh' && ABOVE(card)) foil.edge[3] = .930;
  if (part === 's' && foil.kind === 'reverse' && key === 'sv') foil.low = 1; // only the field with the text is foil (photo of Voltaic Lightning Energy 84); foilfx.js draws it, with the letters of the bar at the top
  if (foil.kind === 'reverse' && key === 'sv') foil.ink = card.sp?.length ? 'm' : 't'; // its small print is black with a white line around it, and the box with the set's letters white: smallprint.js
  if (card.paradox && shape === 'frame') foil.half = 1; // Ancient and Future cards: the rock layers and pixels in the right half behind the text are printed on bare foil (photos of Koraidon 119, Scream Tail 77 and the Ancient Booster Energy Capsule)
  if (/\bLEGEND\b(?! box)/i.test(card.name) && card.d >= 201002 && card.d < 201104) foil.edge[UPPER(card) ? 2 : 0] = UPPER(card) ? 1 : 0; // no border where the two halves meet
  // Reverse holos with an Ancient Trait: only the name's bar and the bottom quarter are foil (Bulbapedia, Holofoil). The picture goes on behind the text there.
  if (how === 'r' && shape === 'inner' && part === 'p' && card.d >= 201502 && card.d < 201509 && /^(Primal Clash|Roaring Skies|Ancient Origins)$/.test(card.set)) Object.assign(foil, { kind: 'reverse', box: [foil.edge[0], .115, foil.edge[2], .745], trait: 1 });
  // On holos it's the other way round: only the picture is foil, down to where it fades out behind the attacks, and its corner behind the HP (scans of Fearow XY57, Regirock XY49, Sableye XY92 and Gyarados XY60, photo of Swellow 72).
  if (how === 'h' && own.includes('inner') && part === 'p' && (/^(Primal Clash|Roaring Skies|Ancient Origins)$/.test(card.set) || (card.set === 'XY Promos' && TRAITS.test(card.no)))) { const [l, t, r] = foil.edge; Object.assign(foil, { kind: 'window', box: [l, .168, r, .74], gem: [.69, t, r, .112, -9, -9, 3, .1] }); }
  if (card.type === 'Prism Rare' && shape === 'window') { const down = foil.box[3] - share(fitted(PRISM.p, LAYOUTS.sm.e, layout.e))[3], [a, b] = [RULE, DIAMOND].map(x => share(fitted(x, LAYOUTS.smhalf.e, layout.e))); foil.gem = [a[0], a[1] + down, a[2], a[3] + down, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2]; }
  const who = subjectOf(card, how, foil.kind, shape); if (who) Object.assign(foil, { at: foil.box, ...who });
  if (layout.round && part !== 's' && !box.length) foil.round = share(layout.round);
  if (layout.b && part === 'p' && !box.length && !/^(Amazing|Prism) Rare$/.test(card.type) && /[12]|^Restored$/.test(card.stage)) { const [at, ...rest] = layout.b, [x, y, strip] = share(rest); foil.badge = { at, x, y, strip, ...(layout.disc && { disc: share(layout.disc) }), ...(shape === 'reverse' && /^(hgss|bw)/.test(key) && { top: foil.edge[1] }) }; }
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
