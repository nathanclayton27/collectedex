// "Which one is yours?": the questions that tell the versions of a card apart, worked out from what's known about each of them. web/finder.js asks them.
// Only what somebody has shown counts: a stamp by its name (every kind of stamp was compared with photos), the place of the foil on the set's own printings, a foil's pattern where a photo,
// a scan or its own name says so. Two patterns are only asked about once somebody has looked at both next to each other (site/finder.json, "pairs"). A card with a version nobody can tell for certain gets no questions at all.
// The catalog lacks versions, above all stamps from tournaments and from abroad. Those we know of (site/finder.json, "missing") count like the others here, so no answer sends their owner to a wrong version: it leads to a page that says this site doesn't have it.
// Every answer has to be false for every version it isn't given to. That's checked from what all of them have on them (bothTrue, odd), and a card where it isn't so gets no questions.
//   finderFiles({ pockets, differs, hand, known }) → { files: { the number a card's grp begins with: { grp: { v, q, g, c, same, note } } }, left: [[grp, why], …], here: missing versions the catalog has by now }
import { foilOf } from '../web/foil.js';
import { foilUniforms } from '../web/app/foilfx.js';
import { kindOf } from '../web/app/foilkinds.js';
import { alike, everyone, keep, next, real } from '../web/finderplan.js';
import { ART } from '../web/stampart.js';
import { placeOf } from '../web/foilrooms.js';
import { energy, logosOf, stampFor } from './stamps.js';
import { nameOf } from './written.js';

const cap = s => s[0].toUpperCase() + s.slice(1), title = s => s.toLowerCase().replace(/(^|[ -])\w/g, m => m.toUpperCase());
// Parts of a version's name that say how it was printed. Every other part has to be a stamp, or be in site/finder.json as one that shows nowhere on the card.
const PRINT = /^(Normal|Non-holo|Holo|Reverse Holo|Unlimited|1st Edition|Shadowless|Red cheeks|(Cosmos|Reverse Cosmos|Cracked Ice|Water Web|Line|Sheen|Tinsel|Mirage|Sparkle|Pixel) holo|((Poké|Master|Dusk|Love|Friend|Quick) Ball|Energy Symbol|Team Rocket) pattern|(Non-holo|Holo) \(deck exclusive\)|)$/;

// ── the stamps ── what build/stamps.js draws, in words: what one reads on it, or what it shows. The drawings and where they sit were compared with photos of the cards (71 kinds, December 2026).
const FEDERAL = { REGIONAL: 'Regional', STATE: 'State', PROVINCE: 'State', CITY: 'City', NATIONAL: 'National', INTERNATIONAL: 'International', OCEANIA: 'Oceania', EUROPE: 'Europe', 'NORTH AMERICA': 'North America', 'LATIN AMERICA': 'Latin America' };
const shield = w => w === 'SERIES' ? 'the Championship Series shield' : w === 'ARENA CUP' ? 'the Arena Cup shield' : w === 'INTERNATIONAL CHALLENGE' ? 'the International Challenge shield' : w === 'GYM|CHALLENGE' ? 'the Gym Challenge shield' : FEDERAL[w] ? `the ${FEDERAL[w]} Championships shield` : null;
const STAMP = {
  play: () => 'the Play! Pokémon logo', playword: () => '“Play! Pokémon”', pumpkin: () => 'a pumpkin with Pikachu’s face', league: w => w ? `“${title(w.replace('|', ' '))}”` : '“Pokémon League”', place: w => `“${w.toLowerCase()} Place”`,
  gold: w => `“${w}”`, professor2: () => 'the Professor Program’s logo', professor: w => `the Professor Program’s logo, ${w.replace('+', '')}`, champ: shield, crest: shield, crestold: shield, champ2: () => 'the Regional Championships shield', champ3: w => FEDERAL[w] ? `the ${FEDERAL[w]} International shield` : null,
  gym: () => '“Pokémon TCG Gym”', thirty: () => 'a 30 with Pikachu’s head', snow: () => 'a white snowflake', snowgold: () => 'a gold snowflake', prerelease: () => '“PRERELEASE”', preold: () => '“PRERELEASE”', ebgames: () => '“EB Games”', ebleaf: () => '“EB Games” with a maple leaf', gamestop: () => '“GameStop”',
  toys: () => '“Toys R Us”', bear: () => '“Build-A-Bear Workshop”', center: () => '“Pokémon Center”', platinum: () => '“PLATINUM” in silver letters', favorite: () => '“What’s Your Favorite?”', thanks: () => '“Thank You”', w: () => 'a gold W', winner: () => '“WINNER”', winnerstar: () => '“Winner” with a star', winnerplain: () => '“WINNER”',
  ballleague: w => `“${title(w)} Ball League”`, horizons: () => '“Pokémon Horizons”', comiccon: () => '“Comic-Con” with an eye', comicreg: () => '“Comic-Con” with an eye', twenty: () => 'a 20 with Pikachu’s head', together: () => '“Pokémon Together”', e3: () => 'a gold E3', legend: () => '“Legendary Pokémon”', day: w => `“Pokémon Day” and ${w}`, pokeday: w => `“Pokémon Day”${w ? ' 2009' : ''}`,
  poketour: () => '“PokéTour 1999”', destiny: () => '“DESTINY DEOXYS”', rocks: () => '“Pokémon Rocks America”', asia: () => '“Asia Promo” with Pikachu', origins: () => '“ORIGINS”', gamesexpo: () => '“Games Expo 2007”', tenth: () => 'a 10 with Pikachu', blackstar: () => 'a black star at the foot', scrye: () => '“SCRYE”', inquest: () => '“InQuest Gamer”', gencon: () => '“GEN CON” with a palm tree', genconflag: () => '“GEN CON” with a checkered flag',
  wizard: () => '“Wizard World Chicago”', raincity: () => '“Rain City Showcase”', seven: () => '“7-Eleven”', dig: () => 'a Pikachu with a digger’s hat', worlds14: () => '“WORLDS 14”', worldch: w => `“World Championships ${w}”`,
  road: w => `“${title(w)}” in the shield`, rank: w => `“${title(w.slice(2))}”`, deck: w => { const [who, no] = w.split(' '); return `a small ${title(who)}${no ? ` and the number ${no}` : ''}`; },
  leaguefoil: () => 'a large Play! Pokémon logo in the foil', ballfoil: () => 'a large ball in the foil',
};
// Several sets can have the same logo in our lists (promos and decks borrow one): the card's own set, or the one the version is named after
const logoName = (at, p, logos) => { const l = (logos?.get(at) ?? []).map(n => n.replace(/( Base Set| Trainer Gallery)$/, '')), own = (p.set ?? '').replace(/ Base Set$/, ''); return l.find(n => (p.variant ?? '').startsWith(n + ' stamp')) ?? l.find(n => n === own) ?? l.find(n => !/^(Deck Exclusives|My First Battle|Blister Exclusives|Miscellaneous|League & Championship|Battle Academy|Prize Pack|SM Trainer Kit|EX Battle Stadium|e-Reader Sample)/.test(n)); };
// Reverse holos of these sets have the set's logo in the lower right corner of the picture: as wide and as high up as it's drawn (foilfx.js), which is somewhere else on Trainers and on Energy cards
const EX_LOGO = /^(Team Rocket Returns|Deoxys|Emerald|Unseen Forces|Delta Species|Legend Maker|Holon Phantoms|Crystal Guardians|Dragon Frontiers|Power Keepers)$/;
// Stamps that mean the same thing to somebody who looks at two cards
const ONE = { preold: 'prerelease', gencon: 'gencon', crestold: 'crest', winnerstar: 'winner', winnerplain: 'winner', comicreg: 'comiccon' };
// Where a stamp is on the card: left, top, right, bottom. Set logos are about half as high as they're wide.
const boxOf = ({ name, side, x, y, w, words }) => { const [a, b] = ART[name] ?? [2, 1], high = w * b / (typeof a === 'function' ? a(words) : a) * 63 / 88; return [side === 'r' ? x - w : x, y - high, side === 'r' ? x : x + w, y]; };
const logoBox = p => foilUniforms({ ...p, variant: p.variant ?? '', rarity: p.type ?? '', tags: p.tags ?? [], area: foilOf(p) }).stampBox;
const FIRST_AT = p => { const [x, y] = p.sp?.length ? [.12, .56] : energy(p) ? [.86, .1] : [.22, .92]; return [x - .06, y - .045, x + .06, y + .045]; };

// What's stamped on a version: { key, say, at }, key '' for nothing, or null when nobody knows
// sides: another version has the same stamp on the other side, so where it is belongs to the answer
export function stampOf(p, { differs = '', hand, logos = new Map(), known = {}, sides } = {}) {
  const parts = (p.variant ?? '').split(' · '), first = /^1st Edition/.test(p.variant ?? '') || /-1h?$/.test(p.id) || known.first?.includes(p.id);
  const drawn = (hand !== undefined ? /^tag:/.test(hand) ? '' : hand : stampFor({ ...p, img: 'https://none/' }, { differs, logos })).split(';').map(l => l.split(',')).filter(l => l[0] && !/^(tag|heal|first)$/.test(l[0]));
  const list = drawn.map(([name, side, x, y, w, words = '']) => ({ name, words: decodeURIComponent(words) })).map((l, i) => { const [name, side, x, y, w] = drawn[i]; return { ...l, box: boxOf({ name, side, x: +x, y: +y, w: +w, words: l.words }) }; }); if (/^International Challenge/.test(p.variant)) for (const l of list) if (l.words === 'INTERNATIONAL') l.words += ' CHALLENGE';
  const said = list.map(({ name, words }) => name === 'logo' ? logoName(words, p, known.logos) && `the ${logoName(words, p, known.logos)} logo` : STAMP[name]?.(words)); if (said.some(x => !x)) return null;
  for (const l of list) if (l.name === 'logo') l.words = logoName(l.words, p, known.logos) ?? l.words;
  if (sides) list.forEach((l, i) => { if (l.name === 'play') { l.words = l.box[0] < .4 ? 'left' : 'right'; said[i] += `, on the ${l.words}`; } });
  // Parts of the name that are no stamp and not known to be nothing
  const open = parts.filter(x => !PRINT.test(x) && !known.plain?.[x] && !/^(\d{4}(–\d{4})?|Series \d+|Left stamp|Right stamp)$/.test(x)); if (open.length && !list.length) return null;
  if (!p.stamp && /-r$/.test(p.id) && EX_LOGO.test(p.set)) { list.push({ name: 'logo', words: p.set, box: logoBox(p) }); said.push(`the ${p.set} logo`); }
  if (first) { list.unshift({ name: 'first', words: '', box: FIRST_AT(p) }); said.unshift('“Edition 1”'); }
  const on = list.map(l => `${ONE[l.name] ?? l.name}${l.words ? `:${l.words}` : ''}`); return { key: on.join('+'), on, said, say: said.length ? cap(listed(said)) : 'No stamp', boxes: list.map(l => l.box), rank: list.some(l => l.name === 'rank'), maybe: known.maybe?.[p.id] ?? [], st: drawn.map(l => l.join(',')).join(';') };
}
const listed = (l, word = 'and') => l.length > 1 ? `${l.slice(0, -1).join(', ')} ${word} ${l.at(-1)}` : l[0] ?? '';
// Words that only say who got the card, beside the stamp of what it was given out at
const RANK = /^(gold:.*|judge|winner.*|place:.*)$/, baseOf = on => on.filter(x => !RANK.test(x));
// What can be on a version: what's surely there, and the same with each of what may be there, too
const canHave = s => s.all ?? [s.on, ...s.maybe.map(x => [...s.on, x])];

// What an answer's picture has to show, as [middle across, middle down, width] of a piece of the card that's 4 wide and 3 high. Stamps that are often seen together ("the shield", "the shield and STAFF") get the same piece, with room for
// all of them, so that one can see what's missing. When they're too far apart to be read that way: only its own, or only the part that another answer is without. But if two pictures would show the same then (STAFF beside two different shields), each has everything.
const PIECE = .75 * 63 / 88, around = l => [Math.min(...l.map(b => b[0])), Math.min(...l.map(b => b[1])), Math.max(...l.map(b => b[2])), Math.max(...l.map(b => b[3]))];
const ALL = 1 / PIECE + .002; // as wide as it takes to see a whole card
const pieceOf = ([l, t, r, b], least) => { const wide = Math.max(r - l, (b - t) / PIECE); return wide > 1 ? [.5, .5, +ALL.toFixed(3)] : [(l + r) / 2, (t + b) / 2, Math.max(least, wide, Math.min(1, wide * 1.14))].map(v => +v.toFixed(3)); };
// A shield on the right and "STAFF" far away on the left, or Play! Pokémon's logo and "Thank You": two pieces beside each other, each half as wide as it would be, [middle across, middle down, width] twice
const HALF = 1.5 * 63 / 88, halfOf = ([l, t, r, b]) => [(l + r) / 2, (t + b) / 2, Math.min(1, Math.max(.2, (r - l) * 1.12, (b - t) / HALF * 1.12))].map(v => +v.toFixed(3));
// which of a version's stamps one can see in a piece, or in two
export const seenIn = ([x, y, w, ...more], s, high = PIECE) => { if (more.length) { const a = seenIn([x, y, w], s, HALF), b = seenIn(more, s, HALF); return s.on.filter(k => a.includes(k) || b.includes(k)); } const W = Math.min(1, w), H = Math.min(1, w * high), l = Math.max(0, Math.min(1 - W, x - W / 2)), t = Math.max(0, Math.min(1 - H, y - H / 2)); return s.on.filter((_, i) => { const b = s.boxes[i]; return b && b[0] > l - .015 && b[1] > t - .015 && b[2] < l + W + .015 && b[3] < t + H + .015; }); };
export function piecesOf(stamps, least) { // stamps: { on, boxes } of every answer
  const parts = stamps.map(s => s.boxes.length ? s.on : []), group = parts.map((_, i) => i); let changed = true;
  while (changed) { changed = false; parts.forEach((a, i) => parts.forEach((b, j) => { if (group[i] !== group[j] && a.some(x => b.includes(x) && x !== 'first')) { const [from, to] = [Math.max(group[i], group[j]), Math.min(group[i], group[j])]; group.forEach((g, k) => { if (g === from) group[k] = to; }); changed = true; } })); }
  const all = stamps.map((s, i) => { if (!parts[i].length) return null; const near = list => pieceOf(around(list), least), fits = list => near(list)[2] <= Math.max(.72, least), ours = stamps.filter((_, j) => group[j] === group[i] && parts[j].length).flatMap(x => x.boxes), own = s.boxes.filter((_, k) => parts.some((x, j) => j !== i && x.length === parts[i].length - 1 && x.every(y => y !== parts[i][k] && parts[i].includes(y))));
    return fits(ours) ? near(ours) : fits(s.boxes) ? near(s.boxes) : near(own.length ? own : s.boxes.slice(-1)); });
  const some = all.map(x => x ?? all.find(Boolean) ?? null), see = some.map((x, i) => x && parts[i].length ? seenIn(x, stamps[i]).join('+') : null);
  return some.map((x, i) => see[i] !== null && see.some((y, j) => j !== i && y === see[i]) ? pieceOf(around(stamps[i].boxes), least) : x).map((x, i) => {
    const { on, boxes } = stamps[i], at = on.map((_, k) => k).filter(k => boxes[k]), rank = at.filter(k => RANK.test(on[k])), rest = at.filter(k => !rank.includes(k)), own = rest.filter(k => !/foil$/.test(on[k])); if (!x || at.length < 2 || pieceOf(around(boxes), least)[2] < .6) return x;
    if (rank.length && rest.length) return [...halfOf(around((own.length ? own : rest).map(k => boxes[k]))), ...halfOf(around(rank.map(k => boxes[k])))];
    return at.length === 2 && !on.some(k => /^rank:/.test(k)) && seenIn(x, stamps[i]).length < 2 ? at.flatMap(k => halfOf(boxes[k])) : x; // two others, and the piece shows only one of them
  });
}

// ── the foil ── where it is: 'no', 'pic', 'not' (all but the picture), 'all', or 'any' (it's foil, but nobody has shown where: basic Energy, which has no picture), and whether that's certain. TCGplayer's word for a stamped version isn't: "Reverse Holofoil" has been a holo before
const SIGN = { 'Poké Ball pattern': 'poke', 'Master Ball pattern': 'master', 'Dusk Ball pattern': 'dusk', 'Love Ball pattern': 'love', 'Friend Ball pattern': 'friend', 'Quick Ball pattern': 'quick', 'Energy Symbol pattern': 'energy', 'Team Rocket pattern': 'rocket' };
const NAMED = /^(Cosmos|Cracked Ice|Water Web|Line|Sheen|Tinsel|Mirage|Sparkle|Pixel) holo$/, PRIZES = 22880; // TCGplayer's number for the Prize Packs
// Reverse holos of rare cards from Hidden Legends to Power Keepers shine in the picture and have something more in foil: a large symbol behind the words, or a golden name and HP (photos of eight, and collexy.com on the EX series). Of a Trainer nobody has shown one, so there it's "in the picture" as well, not "only"
const MORE = /^(reverse-ex-energies|reverse-deoxys|reverse-emerald-unseen|reverse-delta|reverse-legend-maker|reverse-ex-late)$/;
// only: a Prize Pack card that isn't foil, because the same card is in there once more with a foil that's named
export function foilFacts(p, known = {}, only = false) {
  const area = foilOf(p), c = { ...p, name: nameOf(p), rarity: p.type ?? '', variant: p.variant ?? '', area }, kind = kindOf(c), parts = (p.variant ?? '').split(' · '), where = area.kind !== 'none' && p.tags?.includes('basic-energy') ? 'any' : { none: 'no', window: 'pic', frame: 'pic', reverse: 'not', full: 'all' }[area.kind], own = known.where?.[p.id];
  // The foil room (site/foilrooms.json) leaves out what nobody has shown well enough. Then it isn't known here either
  const shown = area.kind === 'none' || !!kind && kind[0] !== 'unproven' && (!known.rooms || !!known.looks?.[kind[0]] || !!placeOf(known.rooms.rooms, kind, c));
  const plain = parts.some(x => known.foil?.[x]), doubt = known.doubt?.some(k => k === kind?.[0]) || parts.some(x => NAMED.test(x)) && parts.includes('Reverse Holo') || area.trait; // "Cracked Ice holo" that's listed as a reverse holo: nobody has shown where it shines
  const prize = p.gid === PRIZES && /-(n|h)$/.test(p.id) && !!known.prize && !known.prize.not.includes(p.id); // Pokémon's own lists of these say the same as TCGplayer
  const sure = own ? true : doubt ? false : !p.stamp || plain || !!only || prize || parts.some(x => NAMED.test(x) || SIGN[x] || /^(Non-holo|Holo|Reverse Cosmos holo|(Non-holo|Holo) \(deck exclusive\))$/.test(x));
  const sign = parts.map(x => SIGN[x]).find(Boolean), bw = /^(Black Bolt|White Flare)$/.test(p.set), look = sign ? `${sign}${bw ? '-many' : ''}` : bw && kind?.[0] === 'reverse-sv-late' || !shown ? null : // Black Bolt and White Flare: their pictures show no mosaic, and there's no photo
    where === 'no' ? 'none' : kind && known.looks?.[kind[0]] !== undefined ? known.looks[kind[0]] : kind?.[1] ?? null;
  // "Holo" on a stamped version or one from a deck doesn't say which foil it is, unless a set list does (decks of 2014 to 2019)
  const told = where === 'no' || sign || !p.stamp || plain || only || parts.some(x => NAMED.test(x) || x === 'Reverse Cosmos holo') || kind?.[0] === 'xy-sm-decks';
  // Reverse holos since Scarlet & Violet, those with a ball or a symbol too, have the box with the set's letters black on white, all others white on black (photos of 15 sets: site/finder.json, code). It's asked about in those sets alone
  const code = !known.code?.includes(p.set) || p.tags?.includes('basic-energy') || area.kind === 'full' || parts.some(x => NAMED.test(x) || x === 'Reverse Cosmos holo') && area.kind === 'reverse' ? null : sign ? 'flip' : !sure ? null : area.kind === 'reverse' ? 'flip' : 'plain';
  return { code, where: sure && !/-many$/.test(look ?? '') ? own ?? where : null, look: sure && told ? look : null, sign: sign ?? '', kind: kind?.[0], edge: area.half ? 'half' : area.kind === 'frame' ? 'edge' : MORE.test(kind?.[0] ?? '') && (/Rare/.test(p.type ?? '') || !p.sp?.length) ? 'more' : 'pic', ...(area.kind === 'reverse' && (area.low || area.box[0] <= 0 && area.box[1] <= 0) && { low: 1 }) };
}

// low: a reverse holo whose foil begins below the picture, with none beside its name (Trainers and Special Energy of Sword & Shield, Special Energy since). Since Scarlet & Violet a holo's gray border shines along with the picture. some: they differ in that, or there's more that shines than the picture
const WHERE = { no: 'Nowhere', pic: 'Only in the picture', edge: 'In the picture and the border', half: 'In the picture and behind some of the words', some: 'In the picture', not: 'Everywhere but the picture', low: 'Only below the picture', all: 'All over the card', any: 'It shines' };
// How a pattern looks, for those that the foil room has no sentence for (site/foilrooms.json: tells). Balls and symbols: which of them it is, since that's what tells the versions apart.
const LOOK = {
  none: 'It doesn’t shine', cosmos: 'Dots, stars and little planets', ice: 'Broken glass', web: 'Waves, like light under water', line: 'Fine upright lines', tinsel: 'Short level stripes', sheen: 'One or two broad slanting bands', mirage: 'Smooth, level bands of the rainbow', sequin: 'Small colored flakes', confetti: 'Small colored flakes', stars: 'Many small stars', starlight: 'Sharp little stars',
  tiles: 'Broken tiles', chains: 'Hexagons with Poké Balls', chevron: 'Rows of tiles with type symbols', bigsign: 'Rows of small type symbols', symbols: 'Outlined type symbols', mirror: 'A plain mirror', plain: 'A plain mirror', rainbow: 'Plain rainbow colors', crosshatch: 'Fine crossed lines', firework: 'Fireworks', energies: 'Rows of Energy symbols', balls: 'Little Poké Balls', pinwheel: 'Little pinwheels',
  poke: 'One large Poké Ball with a plain top', master: 'One large Master Ball with an M', 'poke-many': 'Many Poké Balls', 'master-many': 'Many Master Balls with an M', dusk: 'A Dusk Ball', love: 'A Love Ball with a heart', friend: 'A Friend Ball', quick: 'A Quick Ball', energy: 'An Energy symbol', rocket: 'Team Rocket’s R',
};
// Trainers have no type. Their reverse holos show Poké Balls where a Pokémon's show its type's symbol, and since Scarlet & Violet a gear wheel, too (photos of Professor Sycamore 122 of XY, Professor Kukui 128 of Sun & Moon, Scoop Up Net 165 of Rebel Clash and
// Buddy-Buddy Poffin 144 of Temporal Forces; scans of eight of 2025). Special Energy has coins with a star there (scans of Double Colorless and Mystery Energy of Phantom Forces and of Draw Energy 209 of Cosmic Eclipse).
const TRAINER = { symbols: 'Poké Balls in many sizes, like stickers on top of each other', bigsign: 'Poké Balls in slanting rows', chevron: 'Arrow-shaped tiles in columns, many with a Poké Ball', tiles: 'A mosaic of small stones, with Poké Balls and a gear wheel', energies: 'Little energy symbols of every type' };
const ENERGY = { symbols: 'Round symbols in many sizes, like stickers on top of each other', bigsign: 'Round symbols in slanting rows', chevron: 'Arrow-shaped tiles in columns', tiles: 'A mosaic of small stones', energies: 'Little energy symbols of every type' };
const SPECIAL = { symbols: 'Coins with a star in many sizes, like stickers on top of each other', bigsign: 'One very large coin with a star, and rows of small ones' };
const ONLY = { tiles: 'Only a mosaic of small stones, no dots', chevron: 'Only small tiles, no dots' }, OWN = /^(none|poke|master|poke-many|master-many|dusk|love|friend|quick|energy|rocket)$/;
export const lookOf = (x, rooms, p) => { const own = p && !p.sp?.length && (p.tags?.includes('trainer') ? TRAINER : p.tags?.includes('special-energy') && SPECIAL[x] ? SPECIAL : ENERGY)[x], t = OWN.test(x) ? null : rooms?.tells?.[x], said = own || (Array.isArray(t) ? t.length === 1 ? rooms.rooms.find(r => r.key === t[0])?.tell : null : t); return (said ?? LOOK[x] ?? '').replace(/\.$/, '') || null; };
// Pictures of holo rares are scans of real cards until Arceus, with the dots of their foil on them (all 758 scans until 2023 that stand for something that isn't foil there were looked at: these 54 have them). From HeartGold SoulSilver on they're made from the print itself.
const DIGITAL = 201002;
const LOOKS_AT = { any: [.5, .5], pic: [.5, .3], not: [.5, .74], all: [.5, .5], no: [.5, .5], sign: [.5, .679, .6], balls: [.402, .575, .32], onArt: [.601, .42, .32] }; // the ball behind the words is .44 wide; the small ones: one of them, close up, between the words, or in the picture where the card is white or gray and it would hardly show

// ── what the catalog lacks ── the versions of site/finder.json's "missing", as if they were in it. Those that are in it by now are left out: here(card, name)
function missingOf(all, facts, how, here) {
  const out = []; let n = 0;
  for (const p of all) for (const m of how.known.missing?.[p.id] ?? []) {
    const c = { ...p, id: `${p.pid}x${n++}${/non-holo/i.test(m.name) ? '-n' : /holo/i.test(m.name) ? '-h' : ''}`, variant: m.name, stamp: /^(\w+ )*(Ice )?holo$/i.test(m.name) ? undefined : 1, st: undefined, gid: undefined };
    const words = m.say ?? (m.other ? 'Another stamp' : ''), stamp = words ? { on: m.keys ?? [words], said: [words], say: words, boxes: [], maybe: [] } : stampOf(c, how); if (!stamp) { here?.(all[0], `${m.name} (can’t be drawn)`); continue; } Object.assign(stamp, { key: stamp.on.join('+'), maybe: m.maybe ?? [], bare: !!words });
    const f = { stamp, ...foilFacts(c, how.known), of: all.indexOf(p), names: [m.name], ghost: true };
    if (facts.some((g, i) => g.stamp && [...g.stamp.on].sort().join() === [...stamp.on].sort().join() && (f.where === null || g.where === null && !all[i].stamp || g.where === f.where && (f.look === null || g.look === null || f.look === g.look)) || !!words && all[i].variant?.startsWith(m.name))) { here?.(all[0], m.name); continue; }
    out.push(f);
  }
  // What was given out at the same event stands together: "The Europe shield and “STAFF”, “TOP 8” or “CHAMPION”". And when no other version has that shield, just the shield
  const done = [];
  for (const l of Map.groupBy(out, f => `${f.stamp.other ? 'other' : baseOf(f.stamp.on).join('+')}|${f.where}|${f.look}`).values()) {
    const base = baseOf(l[0].stamp.on), alone = base.length && !facts.some(f => f.stamp && base.every(x => f.stamp.on.includes(x))), few = alone ? [] : l.filter(f => f.stamp.on.length === base.length), many = l.filter(f => !few.includes(f)); done.push(...few); if (many.length < 2) { done.push(...many); continue; }
    const first = many.find(f => !f.stamp.bare && f.stamp.on.length === base.length) ?? many.find(f => !f.stamp.bare) ?? many[0], said = first.stamp.said.filter((_, i) => !RANK.test(first.stamp.on[i])), ranks = many.flatMap(f => f.stamp.said.filter((_, i) => RANK.test(f.stamp.on[i])));
    done.push({ ...first, names: many.flatMap(f => f.names), stamp: { ...first.stamp, key: alone ? base.join('+') : many.map(f => f.stamp.key).join('|'), say: first.stamp.bare && !ranks.length ? first.stamp.say : alone ? cap(listed(said)) : cap(listed([...said, listed(ranks, 'or')])), all: many.flatMap(f => canHave(f.stamp)), open: alone } });
  }
  return done;
}

// ── is it so? ── A version's name says what has to be on it
const NAMES = [[/\bStaff\b/, /STAFF/], [/\b(\d)(?:st|nd|rd|th) Place/, m => new RegExp(`place:${m[1]}`)], [/\b(Top (?:\d+)|Champion|Finalist|Semifinalist|Quarterfinalist)\b(?! ?ship)/, /gold:|rank:/], [/League Challenge/, /LEAGUE\|CHALLENGE/], [/League Cup/, /LEAGUE\|CUP/], [/^(Pokémon )?League(?! C)(?!.*Winner)|^Championship promo/, /league|foil|play/], [/^Play! Pokémon/, /play/], [/^1st Edition/, /first/], [/Professor Program/, /professor/], [/pumpkin/, /pumpkin/], [/Prerelease(?! kit)/, /prerelease|logo/], [/Regional Champ/, /REGIONAL|champ2/], [/State Champ/, /STATE|PROVINCE/], [/City Champ/, /CITY/], [/National Champ/, /NATIONAL/], [/Europe\w* .*Champ/, /EUROPE/], [/North America\w* .*Champ/, /NORTH AMERICA/], [/Oceania\w* .*Champ/, /OCEANIA/], [/Battle Academy/, /deck/], [/pattern$/, /^$/]];
// '' or what doesn't fit: a version without what its name says, with less on it than one whose name is a part of its own, or whose place or rank stands alone when its siblings have the event's stamp beside theirs
export function odd(all, facts) {
  const name = p => p.variant || 'the regular one', plain = p => (p.variant ?? '').split(' · ').filter(x => x && !PRINT.test(x)), at = facts.map(f => f.stamp.on.map(x => x.replace(/^(play):(left|right)$/, '$1')));
  for (const [i, p] of all.entries()) for (const [re, need] of NAMES) { const m = re.exec(p.variant ?? ''); if (m && !(typeof need === 'function' ? need(m) : need).test(at[i].join('+'))) return `nothing of what its name says is on ${name(p)}`; }
  for (const [i, a] of all.entries()) for (const [j, b] of all.entries()) { const [x, y] = [plain(a), plain(b)]; if (i !== j && x.length && x.every(w => y.includes(w)) && !at[i].every(w => at[j].includes(w))) return `${name(b)} lacks what’s on ${name(a)}`; }
  const ranked = [...all.keys()].filter(i => at[i].some(x => /^(gold|place):/.test(x))), bases = i => canHave(facts[i].stamp).map(on => baseOf(on).join('+'));
  for (const i of ranked) for (const j of ranked) if ((!baseOf(at[i]).length || [i, j].every(k => at[k].some(x => /^place:/.test(x)))) && !bases(i).some(x => bases(j).includes(x))) return `${name(all[i])} and ${name(all[j])} should have the same stamp`; return '';
}
// '' or two answers that are both true for one version. facts: of all versions, with those that the catalog lacks
export function bothTrue(card, facts, every = []) {
  const has = (on, l) => l.every(x => on.includes(x)), same = (a, b) => a.length === b.length && has(a, b), rank = x => /^(rank|winner|gold):?/.test(x);
  for (const q of card.q) for (const [say, list] of q.a) for (const [i, f] of facts.entries()) {
    const mine = list.includes(i), about = facts[list[0]]; let yes;
    if (q.k === 'stamp' || q.k === 'rank') {
      const only = /^No |^Nothing|nothing else$/.test(say), says = /^No |^Nothing/.test(say) ? q.k === 'rank' ? [[]] : [every] : about.stamp.open ? [baseOf(about.stamp.on)] : (about.stamp.all ?? [about.stamp.on]).map(on => q.k === 'rank' ? on.filter(rank) : on), part = on => q.k === 'rank' ? on.filter(rank) : on, sets = canHave(f.stamp).map(part);
      yes = says.some(l => sets.some(on => only ? same(on, l) : has(on, l))); if (mine && !(about.stamp.all ? yes : says.every(l => sets.every(on => only ? same(on, l) : has(on, l))))) return `“${say}” isn’t certain for ${card.v[i] ?? f.names}`;
    } else if (q.k === 'where') yes = f.where !== null && (say === WHERE.any ? f.where !== 'no' : say === WHERE.some ? /^(pic|all)$/.test(f.where) : (say === WHERE.pic ? f.edge === 'pic' : say === WHERE.edge ? f.edge === 'edge' : say === WHERE.half ? f.edge === 'half' : 1) && f.where === about.where);
    else if (q.k === 'sign') yes = /^No/.test(say) ? !f.sign : f.sign === about.sign; else yes = f[q.k] !== undefined && f[q.k] !== null && f[q.k] === about[q.k];
    if (yes && !mine) return `“${say}” is true for ${card.v[i] ?? f.names}, too`; if (!yes && mine && q.k !== 'balls') return `“${say}” isn’t true for ${card.v[i] ?? f.names}`;
  }
  return '';
}

// The questions for one card, or the reason why there are none
// The set's letters are asked about when all goes well with them, else without
export function questionsFor(all, given = {}) { const r = questions(all, given, true); return r.why ? questions(all, { ...given, here: undefined }, false) : r; }
function questions(all, { differs = {}, hand = {}, logos, known = {}, here } = {}, coded) {
  if (all.some(p => !p.img)) return { why: 'no picture of one of them' }; // the answers are pictures
  const how = { logos, known, sides: all.some(o => / (Left|Right) stamp$/.test(o.variant)) }, foiled = k => all.some(p => /-h$/.test(p.id) && (p.variant ?? '').startsWith(k + ' · ')), base = p => p.set === 'Base Set' ? known.base?.[p.variant] ?? {} : {}, mon = p => p.sp?.length > 0;
  const facts = all.map(p => ({ stamp: stampOf(p, { ...how, differs: differs[p.id], hand: hand[p.id] }), ...foilFacts(p, known, /^Play! Pokémon stamp$/.test(p.variant) && /-n$/.test(p.id) && foiled(p.variant)), shadow: mon(p) ? base(p).shadow ?? null : null, year: mon(p) ? null : base(p).year ?? null, red: base(p).red ?? null })); // the frame of a Trainer or an Energy card never had a shadow
  const unknown = all.filter((p, i) => !facts[i].stamp); if (unknown.length) return { why: `nobody knows what’s different: ${unknown[0].variant.replace(/ · no\. \d+/, '')}` }; const wry = odd(all, facts); if (wry) return { why: `doesn’t fit together: ${wry}` };
  facts.push(...missingOf(all, facts, how, here)); const v = all.map(p => p.id), g = facts.slice(all.length).map(f => ({ n: f.names, of: f.of, ...(!f.stamp.bare && { st: f.stamp.st }) })), of = i => all[i] ?? all[facts[i].of];
  const q = [], part = (k, key, answer) => { const by = Map.groupBy([...facts.keys()].filter(i => key(facts[i]) != null), i => key(facts[i])); if (by.size > 1 && [...by.values()].some(l => l[0] < all.length)) q.push({ k, a: [...by].map(([x, l]) => answer(x, l)) }); }, order = (k, list) => q.at(-1)?.k === k && q.at(-1).a.sort((a, b) => list(a) - list(b));
  // Stamps first: they're printed, so nobody can be wrong about them. What all versions have says nothing.
  const every = facts.every(f => f.stamp.on.length) ? facts[0].stamp.on.filter(x => facts.every(f => canHave(f.stamp).every(on => on.includes(x)))) : [], rank = facts.some(f => f.stamp.rank);
  // "The shield" is true for the shield with STAFF as well: say that there's nothing else
  const more = s => s.key && !s.open && !s.all && !rank && facts.some(f => f.stamp !== s && canHave(f.stamp).some(on => on.length > s.on.length && s.on.every(x => on.includes(x)))) ? ', nothing else' : '';
  part(rank ? 'rank' : 'stamp', f => f.stamp.key, (x, l) => { const s = facts[l[0]].stamp; return [every.length && s.on.every(y => every.includes(y)) ? rank ? 'Nothing like that' : 'No other stamp' : x ? rank ? s.say.replace(/^.* and (?=“)/, '').replace(/^\w/, m => m.toUpperCase()) : s.say + more(s) : rank ? 'Nothing like that' : 'No stamp', l, null]; });
  for (const a of q.at(-1)?.a ?? []) { const b = q.at(-1).a.find(b => b[0].startsWith(`${a[0]} with `)); if (b) a[0] = b[0].replace(' with ', ' without '); } // “EB Games”, with a maple leaf or without one
  order(rank ? 'rank' : 'stamp', a => /^(No |Nothing)/.test(a[0]) ? -1 : a[0] === 'Another stamp' ? 9 : +(/(\d)(st|nd|rd|th) Place/.exec(a[0])?.[1] ?? 0)); { const s = q.at(-1); if (s) piecesOf(s.a.map(a => facts[a[1][0]].stamp), rank ? .66 : s.a.every(a => facts[a[1][0]].stamp.on.every(x => /^deck/.test(x))) ? .24 : .34).forEach((x, i) => { s.a[i][2] = x ?? [.5, .5, +ALL.toFixed(3)]; }); }
  if (facts.some(f => f.red)) part('red', f => f.red, (x, l) => [x ? 'Red' : 'Yellow', l, [.42, .3]]);
  // Little balls light up over the whole card, over the picture too, so somebody would say it shines everywhere: ask for them first. A Trainer's reverse holo has some as well, but not over the picture
  // Before that and before everything else that takes a lamp: the small box at the lower left, which tells a reverse holo in any light
  const many = facts.some(f => /-many$/.test(f.look ?? '')), letters = () => { if (coded) part('code', f => f.code, (x, l) => [x === 'flip' ? 'Black letters on white' : 'White letters on black', l, [.158, .951, .25]]); order('code', a => /^Black/.test(a[0])); };
  if (many) letters(); if (many) part('balls', f => /-many$/.test(f.look ?? '') ? f.look : 'no', (x, l) => [x === 'no' ? 'No, or not over the picture' : LOOK[x], l, all[0].tags?.some(t => /^(colorless-type|metal-type|trainer)$/.test(t)) ? LOOKS_AT.onArt : LOOKS_AT.balls]);
  order('balls', a => ['No, or not over the picture', LOOK['poke-many'], LOOK['master-many']].indexOf(a[0]));
  // One large ball or symbol behind the words is printed too, darker or lighter than what's around it: it's there in any light
  const signs = new Set(facts.filter(f => f.sign && !/-many$/.test(f.look ?? '')).map(f => f.sign)), none = [...signs].every(x => /^(poke|master)$/.test(x)) ? 'No large ball' : 'Nothing large';
  if (signs.size) part('sign', f => signs.has(f.sign) ? f.sign : 'no', (x, l) => [x === 'no' ? none : LOOK[x], l, LOOKS_AT.sign]); order('sign', a => [none, LOOK.energy, LOOK.poke, LOOK.master].indexOf(a[0]) + 1 || 9); if (!many) letters();
  const spot = l => { const e = new Set(l.map(i => facts[i].edge)); return WHERE[e.size > 1 || e.has('more') ? 'some' : [...e][0]]; };
  const rest = WHERE[facts.every(f => f.where !== 'not' || f.low) ? 'low' : 'not'], at = (x, l) => x === 'pic' ? spot(l) : x === 'not' ? rest : WHERE[x]; // the championships' have another foil, and nobody has shown whether their names are flat: then the words are the ones that are true for both
  part('where', f => f.where, (x, l) => [at(x, l), l, LOOKS_AT.all]); order('where', a => Object.values(WHERE).indexOf(a[0]));
  if (facts.some(f => f.shadow === 0)) part('shadow', f => f.shadow, (x, l) => [x ? 'Yes, a dark one' : 'No', l, [.87, .3]]);
  // Base Set's Trainers and Energy cards: "©1995, 96, 98 Nintendo" on Unlimited ones, "©1995, 96, 98, 99 Nintendo" on the earlier ones. Read on the scans of all 33 (docs/UPDATES.md). The year before "Wizards" is another matter: 1999 on nearly all of them, whatever the print
  part('year', f => f.year, (x, l) => [x, l, [.385, .945, .28]]);
  // Reverse holos with cosmos can have the tiles of the regular ones as well (Costco's Pikachu 25 of 151): what the others don't have are the dots
  const dots = facts.some(f => f.look === 'cosmos' && f.where === 'not'), tell = (x, i) => dots && x !== 'cosmos' && facts[i].where === 'not' ? ONLY[x] ?? null : lookOf(x, known.rooms, of(i));
  part('look', f => f.sign ? null : f.look, (x, l) => [tell(x, l[0]), l, LOOKS_AT[facts[l[0]].where] ?? LOOKS_AT.all]);
  const card = { v, q, ...(g.length && { g }) }, same = known.same?.[all[0].grp], ours = facts.slice(0, all.length), all_ = k => ours.every(f => f[k] !== null && f[k] === ours[0][k]) && !q.some(x => x.k === k); if (same) card.same = same.map(([ids, say]) => [ids.map(id => v.indexOf(id)), say]);
  // What's the same for all of them isn't asked, but it's something to compare in the end
  const c = {}; if (every.length) c.stamp = cap(listed(ours[0].stamp.said.filter((_, i) => every.includes(ours[0].stamp.on[i])))); else if (!q.some(x => x.k === 'stamp' || x.k === 'rank')) c.stamp = ours[0].stamp.say; if (all_('where') && !ours[0].sign) { c.where = at(ours[0].where, [...ours.keys()]); if (all_('look') && ours[0].where !== 'no') c.look = lookOf(ours[0].look, known.rooms, all[0]) ?? undefined; } card.c = c;
  const unsaid = v.flatMap((_, i) => facts[i].stamp.maybe.length ? [i] : []); if (unsaid.length) card.m = unsaid; const note = v.flatMap((id, i) => known.notes?.[id] ? [[i, known.notes[id]]] : []); if (note.length) card.note = note;
  const dotted = v.flatMap((_, i) => all[i].type === 'Holo Rare' && all[i].d < DIGITAL ? [i] : []); if (dotted.length) card.d = dotted;
  const two = bothTrue(card, facts, every); if (two) return { why: `two answers: ${two}`, card };
  // What a question may not ask yet, seen from here: somebody hasn't shown what's true for a version, or hasn't seen two patterns next to each other
  const wrong = (step, left, unsure) => {
    if (step.k === 'where' && step.a.some(a => a[0] === WHERE.any)) return 'where: nobody has shown where these shine';
    // Whoever holds one of those that are left has to find an answer that's true for it. Yes or no always has one, and so has: nowhere, in the picture, or everywhere else
    const open = left.find(i => real(card, i) && !step.q.a.some(a => a[1].includes(i))), says = step.a.map(a => a[0]), whole = step.k === 'shine' || step.k === 'where' && says.includes(WHERE.no) && says.includes(rest) && says.some(x => /^(Only i|I)n the picture/.test(x)); if (open !== undefined && !(unsure && whole)) return `${step.k}: not certain for ${all[open].variant || 'the regular one'}`;
    // Whether something shines at all is sure for new sets too. Where, and how, only once somebody has looked at one.
    if (/^(where|look|sign|balls)$/.test(step.k) && all[0].d > (known.until ?? 0)) return 'newer than what was looked at'; if (!/^(look|sign|balls)$/.test(step.k)) return null; if (step.a.some(a => !a[0])) return `no words for ${step.k}`;
    const l = step.a.map(a => facts[a[1].find(x => left.includes(x))]).map(f => step.k === 'look' ? f.look : f.sign ? f.look : '').filter(Boolean);
    for (const a of l) for (const b of l) if (a < b && !known.pairs?.[`${a}|${b}`]) return `nobody has compared ${a} and ${b}`; return null;
  };
  // Every version has to be found by the answers that are true for it, and by nothing else
  for (const i of everyone(card)) {
    let left = everyone(card), step;
    while (step = next(card, left)) {
      const mine = step.a.find(a => a[1].includes(i)), why = wrong(step, left); if (why) return { why, card }; if (!mine) break; // one that the catalog lacks, and nobody has shown its foil
      left = keep(left, step.q, mine);
    }
    const few = left.filter(j => real(card, j)); if (real(card, i) && few.length > 1 && !alike(card, few)) return { why: `look the same: ${few.map(j => all[j].variant || 'regular').join(' / ')}`, card };
  }
  // After "Not sure" a question comes earlier than it would have, with more versions left. If it can't be asked then, it isn't: not, the questions somebody has to have answered before it.
  const seen = new Set(), after = (left, skip) => {
    const at = `${left}|${skip}`; if (seen.has(at)) return; seen.add(at); let step;
    while ((step = next(card, left, skip)) && wrong(step, left, skip.length)) (step.q.not ??= []).push(...skip.filter(k => !step.q.not.includes(k)));
    if (step) { for (const a of step.a) after(keep(left, step.q, a), skip); after(left, [...skip, step.q.k]); }
  }; after(everyone(card), []);
  return { card };
}

// A version's id is its product and its printing (718145-n), and TCGplayer's printings come and go with its list of prices: 718145 can be 718145-n tomorrow. What site/finder.json says stays with its version then.
// gone: what it says about versions that aren't in the catalog today.
function today(known, pockets) {
  const ids = new Set(pockets.map(p => p.id)), grps = new Set(pockets.map(p => p.grp)), by = Map.groupBy(pockets, p => String(p.pid)), gone = [];
  // scan: any printing of the product will do, they share their picture
  const now = (id, scan) => { if (ids.has(id)) return id; const [pid, code] = id.split('-'), fit = (by.get(pid) ?? []).filter(p => scan || !code || p.id === pid); if (fit.length === 1 || scan && fit.length) return fit[0].id; gone.push(id); return null; };
  const list = l => l?.map(id => now(id)).filter(Boolean), keys = (table, scan) => table && Object.fromEntries(Object.entries(table).map(([id, x]) => [now(id, scan), x]).filter(([id]) => id)), cards = table => { for (const grp of Object.keys(table ?? {})) if (!grps.has(grp)) gone.push(grp); return table; };
  return { gone, known: { ...known, missing: keys(known.missing, true), maybe: keys(known.maybe), where: keys(known.where), notes: keys(known.notes), first: list(known.first), out: cards(known.out), prize: known.prize && { ...known.prize, not: list(known.prize.not) },
    same: known.same && Object.fromEntries(Object.entries(cards(known.same)).filter(([grp]) => grps.has(grp)).map(([grp, l]) => [grp, l.map(([two, say]) => [list(two), say]).filter(([two]) => two.length > 1)]).filter(([, l]) => l.length)) } };
}

export function finderFiles({ pockets, differs = {}, hand = {}, known = {}, least = 3 }) {
  const logos = logosOf(pockets), files = {}, left = [], names = new Map(), here = []; for (const [set, at] of logos) names.set(at, [...names.get(at) ?? [], set]); const { gone, known: own } = today(known, pockets); known = { ...own, logos: names };
  for (const [grp, list] of Map.groupBy(pockets, p => p.grp)) {
    if (list.length < least) continue; const all = list.toSorted((a, b) => a.vo - b.vo), out = known.out?.[grp]; const r = out ? { why: out } : questionsFor(all, { differs, hand, logos, known, here: (p, name) => here.push([p, name]) });
    if (r.why) { left.push([grp, r.why, all, r.card]); continue; } (files[grp.split('-')[0]] ??= {})[grp] = r.card;
  }
  return { files, left, here, gone };
}
