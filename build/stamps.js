// Versions of a card that would look exactly the same, because the picture hosts have only one scan of them. A version with a stamp gets it drawn on (web/stamps.js), an Unlimited card loses the
// 1st Edition stamp of its scan, and whatever is still the same after that gets a small label. Where the stamps go was measured on photos of real ones.
//   stampFor(pocket, { differs, logos }) → "play,r,.972,.477,.207" or ''       differs: what site/differences.json says about it, logos: a set's name → its folder at TCGdex
//   addStamps(pockets, { differs, own }) → how many; own: ids whose picture is of just that version. Sets p.st and the note p.like
//   lookAlikes(pockets) → groups of versions with the same picture, foil and stamp
import { foilOf } from '../web/foil.js';
import { foilUniforms } from '../web/app/foilfx.js';
import { tagWidth } from '../web/stamps.js';

const n = x => String(+x.toFixed(3)).replace(/^0(?=\.)/, ''), at = (name, side, x, y, w, words) => [name, side, n(x), n(y), n(w), ...(words ? [encodeURIComponent(words)] : [])].join(',');
// The sets whose scans all show a 1st Edition card.
const EDITION = /tcgdex\.net\/en\/(base\/base[1235]|gym\/gym[12]|neo\/neo[1-4])\/|pokemontcg\.io\/(base[1235]|gym[12]|neo[1-4])\//, first = p => /1st Edition/i.test(p.variant ?? '') || /-1h?$/.test(p.id);
const energy = p => !p.sp?.length && /\bEnergy\b(?! (Search|Removal|Retrieval|Charge|Flow|Restore|Stadium|Ark|Amplifier|Recycle|Switch|Loto|Spinner|Sticker))/.test(p.name);
// What the scans have already. The promos of prereleases show their set's logo at the lower right, a few at the left; Sun & Moon's alternate numbers (68a) their League's or championship's stamp; the World Championships' cards say so.
const LOGO_LEFT = /\/(BW75|XY39|XY46|XY60|SM11|SM159|SWSH066|svp\/18[1-4])(\.png)?$/, STAMPED = /pokemontcg\.io\/sm\w*\/\d+a\.png$/, WORLDS = /^(Tropical Beach|Champions Festival|Paradise Resort|Festival der Champions)/;
const yearOf = v => +(/\b((?:19|20)\d\d)\b/.exec(v)?.[1] ?? 0);
const EVENTS = [[/North America International/i, 'INTERNATIONAL'], [/Latin America/i, 'LATIN AMERICA'], [/Europe Champ/i, 'EUROPE'], [/Oceania/i, 'OCEANIA'], [/North America Champ/i, 'NORTH AMERICA'], [/Regional/i, 'REGIONAL'], [/State\b/i, 'STATE'], [/City\b/i, 'CITY'], [/National/i, 'NATIONAL'], [/Arena Cup/i, 'ARENA CUP'], [/League Cup/i, 'LEAGUE|CUP'], [/League Challenge/i, 'LEAGUE|CHALLENGE'], [/Gym Challenge/i, 'GYM|CHALLENGE'], [/Stadium Challenge/i, 'STADIUM|CHALLENGE'], [/World/i, 'WORLD'], [/Asia Champ/i, 'ASIA'], [/Professor Program/i, 'PROFESSOR|PROGRAM']];
// Words of their own, and the color they have on the card.
const WORDS = [[/Pokémon Center (NY|New York)/i, 'POKÉMON CENTER NY'], [/\bE3\b/, 'E3~#e0a500'], [/Pok[ée]Tour/i, 'POKÉTOUR 1999'], [/San Diego Comic-Con|Comic-Con/i, 'COMIC-CON'], [/Origins/i, 'ORIGINS'], [/Gen Con/i, 'GEN CON'], [/Games Expo/i, 'GAMES EXPO~#22509b'], [/Wizard World/i, 'WIZARD WORLD'], [/Rocks America/i, 'ROCKS AMERICA~#2d56b0'], [/10th Anniversary/i, '10TH ANNIVERSARY'], [/20th Anniversary/i, '20TH ANNIVERSARY'], [/Horizons/i, 'HORIZONS'], [/Destiny Deoxys|Movie promo/i, 'DESTINY DEOXYS~#e8d27a'], [/Pokémon Together/i, 'POKÉMON TOGETHER'], [/Worlds? (19|20)\d\d/i, 'WORLDS'], [/25th/i, '25~#e0a500'], [/\bJR\b/, 'JR'], [/Trick or Trade/i, 'TRICK OR TRADE~#e07a18']];

// The League's prizes have its stamp since Black & White, and the Energy cards since 2007. The ones before that only have a foil of their own.
const LEAGUE = (p, t) => /(Ultra|Great|Poké|Master) Ball League/i.test(t) || /Pokémon League|League promo/i.test(t) && (p.d >= 201104 || p.d === 201100 && /Pokémon League/.test(t) || p.d >= 200700 && p.d < 201100 && /^League &/.test(p.set ?? ''));
export function stampFor(p, { differs = '', logos = new Map() } = {}) {
  const v = p.variant ?? '', t = `${v} ${differs}`, { box: [L, , R, B] } = foilOf(p), promo = / Promos$/.test(p.set ?? '') && (p.d ?? 0) >= 201205, taken = promo && !LOGO_LEFT.test(p.img) && (!WORLDS.test(p.name) || p.d === 201308 || p.d >= 201708), owner = promo && !taken && p.d >= 202303, whole = !!p.tags?.includes('full-art'), b = whole ? .66 : B - (p.sp?.length && p.d >= 200705 && p.d < 201104 ? .034 : 0), out = [], year = yearOf(v), d = p.d ?? 0; let right = false; // portrait: since Journey Together a Trainer's Pokémon has the Trainer at the lower right, and the stamp is on the left. So is that of Black Bolt and White Flare
  const portrait = !promo && d >= 202503 && p.sp?.length > 0 && /^(Team Rocket|[A-Z][\wé.]*)['’]s /.test(p.name), flare = /^(Black Bolt|White Flare)$/.test(p.set ?? ''), shop = d >= 202005 ? /(GameStop|EB Games) exclusive/i.exec(v)?.[1].toLowerCase().replace(' ', '') : undefined;
  const put = (...a) => { if (a[1] === 'r') { right = true; a[2] = Math.min(a[2], a[0] === 'day' || a[0] === 'thirty' || a[0] === 'favorite' ? .992 : .975); } out.push(at(...a)); };
  if (EDITION.test(p.img) && !first(p)) out.push(at('heal', p.sp?.length ? 'p' : energy(p) ? 'e' : 't', 0, 0, 0));
  else if (/^a 1st Edition stamp/.test(differs)) put('first', 'l', L - .042, B + .108, .085);
  // Prize Packs' stamp: on V cards above the first attack, and smaller since late 2023 with cosmos foil and since 2025 on all (measured on photos of 24 cards)
  const low = whole ? .67 : d >= 202002 && d < 202303 && /\bV(MAX|STAR)?$/.test(p.name) ? /VSTAR/.test(p.name) ? .51 : /VMAX/.test(p.name) ? .605 : .625 : B + .005, wide = d >= 202303 && (/cosmos/i.test(v) || +p.pid >= 640000) ? .177 : .207;
  const stamp = v.split(' · ').find(x => / stamp$/.test(x)) ?? '', deck = /(Pikachu|Eevee|Mewtwo|Darkrai|Charizard|Cinderace|Armarouge)( stamp| deck)/.exec(v), set = /^(.+) stamp$/.exec(stamp)?.[1], event = EVENTS.find(([re]) => re.test(t))?.[1], store = WORDS.find(([re]) => re.test(t))?.[1];
  const folder = name => logos.get(name) ?? logos.get(`${name} Base Set`), logo = name => folder(name) && (whole ? put('logo', 'r', .955, .843, .33, folder(name)) : portrait || flare ? put('logo', 'l', .03, b + .008, .29, folder(name)) : d >= 202303 ? put('logo', 'r', .97, b + .006, .32, folder(name)) : put('logo', 'r', Math.min(.985, R + .03), b + .012, .27, folder(name))) === undefined;
  if (d >= 202303 && p.sp?.length && /^League promo · Reverse|^Pokémon Day 2026$/i.test(v)) out.push(at('leaguefoil', 'l', .275, .815, .465));
  if (/What.s Your Favorite/i.test(t)) put('favorite', 'r', .985, b + .066, .17);
  else if (/Pokémon Day/i.test(t)) d < 201101 ? put('pokeday', 'r', .915, b - .003, .23, year === 2009 ? 'DAY 2009' : '') : put('day', 'r', .995, b + .025, .182, String(year || (d === 202501 ? 2025 : '')));
  else if (/30th Celebration/i.test(v)) put('thirty', 'r', .985, b + .02, .165);
  else if (/pumpkin/i.test(t)) put('pumpkin', 'r', R + .02, b + .012, .15);
  else if (/Countdown|Holiday Calendar|snowflake/i.test(t)) put('snow', 'r', .975, b + .0055, .242);
  else if (/Battle Academy/.test(v) && deck) put('deck', 'r', R - .004, b - .003, .095, `${deck[1].toLowerCase()} ${/no\. ?(\d+)/.exec(v)?.[1] ?? ''}`.trim());
  else if (/^Play! Pokémon stamp|Library exclusive/i.test(v) && !(year && year < 2020)) /Left stamp/i.test(v) || portrait ? put('play', 'l', L - .062, low, wide) : put('play', 'r', R + .052, low, wide);
  else if (/Play! Pokémon|^Player Rewards/i.test(t)) put('word', 'r', R - .01, b - .006, .3, 'PLAY! POKÉMON');
  else if (/Gym stamp/i.test(t) || /Gym Challenge/i.test(t) && d >= 202001) put('gym', 'r', R + .02, b + .005, .15);
  else if (/\bW stamp|gold W\b/.test(t)) put('w', 'r', R - .02, B - .012, .11);
  else if (/Build-A-Bear/i.test(t)) put('bear', 'l', L + .022, b + .018, .34);
  else if (shop) put(shop, portrait ? 'l' : 'r', portrait ? shop === 'gamestop' ? .043 : .018 : shop === 'gamestop' ? .975 : .968, b + (shop === 'gamestop' ? .011 : .004), shop === 'gamestop' ? .3 : .31, shop === 'gamestop' && [234699, 242553].includes(+p.pid) ? '#26262a' : '');
  else if (/Toys R Us/i.test(t)) put('toys', 'r', R - .015, b - .008, .31);
  else if (/Fossil Museum/i.test(v)) put('dig', 'r', .976, b + .061, .215);
  else if (/^Asia promo/i.test(v)) put('asia', 'r', .957, b + .044, .155);
  else if (store && !(/^DESTINY/.test(store) && year > 2005)) put('word', 'r', R - .008, b - .006, store.split('~')[0].length < 5 ? .2 : .31, store);
  else if (/Pokémon Center/i.test(t)) whole ? put('center', 'r', .975, .838, .32) : put('center', 'l', L - .062, B + .012, .325);
  else if (/^European promo/i.test(v) && logos.get(p.set)) logo(p.set); // Temporal Forces: in the lower right corner of the picture (Bulbapedia, and a shop's "European Promo, Expansion Stamp"); Paradox Rift: "Paradox Rift stamp", Europe
  else if (/Best Buy/i.test(v) && logos.get(p.set)) d >= 202403 ? logo(p.set) : put('logo', 'r', .984, B + .01, .18, logos.get(p.set));
  else if (/Burger King/i.test(v)) { const name = /the (.+?) logo/.exec(differs)?.[1] ?? 'Platinum'; if (folder(name)) put('logo', 'r', R - .02, B - .036, .235, folder(name)); else put('word', 'r', R - .015, B - .036, .24, name.toUpperCase()); }
  else if (STAMPED.test(p.img) && event && (event === 'NORTH AMERICA' || !/121a/.test(p.img))) right = true;
  else if (/^LEAGUE/.test(event)) put('league', 'r', R - .017, b - .012, .146, event);
  else if (event) d < 201104 || /PROFESSOR/.test(event) ? put('crest', 'r', R - .005, b - .016, .2, event) : p.sp?.length ? put('champ', 'r', R + .018, b + .068, .185, event) : put('champ', 'r', R - .011, b - .006, .187, event);
  else if (LEAGUE(p, t)) put('league', 'r', R - .017, b - .012, .146, /(Ultra|Great|Master) Ball League/i.exec(t)?.[0].toUpperCase().replace(' LEAGUE', '|LEAGUE'));
  else if (/Prerelease/i.test(t)) { if (promo) right = taken; else if (d < 200305) put('word', 'r', R - .02, b - .012, .32, 'PRERELEASE~#2f8f45'); else if (d >= 200705 && d < 201011 || !logos.get(p.set)) put('prerelease', 'r', R - .012, b - .016, .36); else out.push(at('logo', 'l', .02, B + .014, .27, logos.get(p.set))); }
  else if (/\bWinner\b/i.test(t)) taken ? put('winner', 'l', L + .02, b - .014, .27) : put('winner', 'r', R - .017, b - .014, .3);
  else if (set && !deck && !/^(Pikachu|Eevee|E3|Gym|W)$/.test(set) && !logo(set)) put('word', 'r', R - .008, b - .006, .3, set.toUpperCase().slice(0, 18));
  const place = /\b([1-4])(?:st|nd|rd|th) Place/i.exec(t), rank = /\b(Quarterfinalist|Semifinalist|Finalist|Champion|Top \d+)\b(?! ?ship)/i.exec(v)?.[1];
  if (place) put('place', right ? 'l' : 'r', right ? L + .02 : R - .02, b - .008, .1, ['', '1ST', '2ND', '3RD', '4TH'][place[1]]);
  if (taken || p.d >= 200902 && p.d < 201002 && / (G|GL|C|FB|4)( \d+)?$/.test(p.name)) right = true; if (rank) put('gold', right ? 'l' : 'r', right ? L + .02 : R - .02, b - .012, Math.min(.3, rank.length * .026), rank.toUpperCase());
  if (/\bstaff\b/i.test(t)) { const low = owner || out.some(x => x.startsWith('logo,l')); put('gold', low || !right && !rank ? 'r' : 'l', low ? .93 : right || rank ? L + .025 : R - .02, low ? .833 : rank || place ? b - .055 : b - (p.sp?.length && d >= 201104 && d < 201701 ? .03 : .014), .134, 'STAFF'); }
  return out.join(';');
}

// What a card looks like, as far as anybody can see.
const looks = p => { const c = { ...p, variant: (p.variant || '').replace('Reverse Holo', 'Reverse holo'), rarity: p.type || '', tags: p.tags ?? [], area: foilOf(p), set: p.set ?? '' }, u = foilUniforms(c); return [p.img, u.fx ? JSON.stringify({ ...u, fxa: u.fxa.slice(0, 3) }) : '', p.st ?? ''].join('|'); };
export function lookAlikes(pockets) { const by = Map.groupBy(pockets.filter(p => p.img), looks); return [...by.values()].filter(l => l.length > 1); }

const PLAIN = /^(Normal|Holo|Reverse Holo|Unlimited|)$/i, FINISH = /^(Reverse holo|Holo|Non-holo|Normal|Unlimited)$/i;
// What tells a version from the others that look like it: the part of its name that isn't on the picture yet, else its number or its set.
function wordsFor(p, all) {
  const parts = (p.variant ?? '').split(' · ').filter(w => !FINISH.test(w)).map(w => w.replace(/^(Non-holo|Holo) \(deck exclusive\)$/, 'Deck version').replace(/ \(.*\)$/, '').replace(/^Alolan (\w+) half deck$/, '$1 deck')), stamped = /(^|;)(?!heal|tag)/.test(p.st ?? '') && p.st, own = stamped && parts.length > 1 ? parts.slice(1) : parts;
  const name = own.join(' · '), alone = x => all.filter(q => q !== p).every(q => x(q) !== x(p)); if (name && name.length <= 26) return name; if (name) return own.at(-1).slice(0, 26);
  if (p.no && alone(q => q.no)) return `No. ${p.no.split('/')[0]}`; if (alone(q => q.set)) return p.set.replace(/^.*: /, '').slice(0, 26); return `${all.indexOf(p) + 1} of ${all.length}`;
}
const label = (p, w) => { const { box: [L, , , B] } = foilOf(p); return at('tag', 'l', L + .012, B - (/(^|;)play,l/.test(p.st ?? '') || /Play! Pok/.test(p.variant ?? '') || w === 'No stamp' ? .13 : .012), tagWidth(w), w); };
const GRID = /^(no foil|foil |energy symbols in the foil|no strip)/;
// hand: site/stamps.json, for scans that aren't what the lists say: an id → its stamps, 'tag:' and words for a label, or '' for none.
export function logosOf(pockets) { const logos = new Map(); for (const p of pockets) { const m = /tcgdex\.net\/en\/(\w+\/[\w.]+)\//.exec(p.img ?? ''); if (m && !p.mixed && !logos.has(p.set) && !/promo/i.test(p.set)) logos.set(p.set, m[1]); } return logos; }
// TCGdex doesn't have the logo of every set: the same one at pokemontcg.io, or none.
export async function checkLogos(logos, there) { for (const [set, at] of logos) if (!await there(`https://assets.tcgdex.net/en/${at}/logo.webp`)) { const other = `https://images.pokemontcg.io/${at.split('/')[1].replace(/^([a-z]+)0+(?=\d)/, '$1').replace('.', 'pt')}/logo.png`; if (await there(other)) logos.set(set, other); else logos.delete(set); } return logos; }
export function addStamps(pockets, { differs = {}, own = {}, hand = {}, logos = logosOf(pockets) } = {}) {
  const shared = new Map(); for (const p of pockets) if (p.img) shared.set(p.img, (shared.get(p.img) ?? 0) + 1); let count = 0, labelled = 0;
  for (const p of pockets) {
    if (!p.img || own[p.id]) continue; if (p.id in hand) { if (hand[p.id].startsWith('tag:')) { p.st = label(p, hand[p.id].slice(4)); p.like = 'The scan is of another version. This one doesn’t have its stamp.'; labelled++; } else if (hand[p.id]) { p.st = hand[p.id]; p.like = 'This version’s stamp is drawn onto the picture here. The real one can look a little different.'; count++; } continue; } const d = differs[p.id] ?? '', old = EDITION.test(p.img) && !first(p); if (!old && (shared.get(p.img) < 2 || PLAIN.test(p.variant ?? '') && !/stamp/.test(d))) continue;
    const st = stampFor(p, { differs: d, logos }); if (!st) continue; p.st = st; count++;
    if (/^heal,\w,0,0,0$/.test(st)) { p.like = 'The scan is of a 1st Edition card. Its stamp is taken off here.'; continue; }
    p.like = d && !GRID.test(d) ? `This version has ${d}. It’s drawn onto the picture here.` : 'This version’s stamp is drawn onto the picture here. The real one can look a little different.';
  }
  // Still the same: a label on every one but the most ordinary.
  let labels = labelled; for (const l of lookAlikes(pockets)) { const first = l.find(p => PLAIN.test(p.variant ?? '')) ?? l[0], used = new Set(); for (const p of l) if (p !== first) { let w = wordsFor(p, l); if (used.has(w)) w = `${w.slice(0, 20)} · ${l.indexOf(p) + 1}`; used.add(w); p.st = [p.st, label(p, w)].filter(Boolean).join(';'); labels++; } }
  return { count, labels, left: lookAlikes(pockets) };
}
