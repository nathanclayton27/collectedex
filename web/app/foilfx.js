// What a card's foil looks like: its pattern, and the set's logo stamped on reverse holos from 2004 to 2007. Where the foil lies is in ../foil.js.
//
//   patternOf(card) → a key of PATTERNS
//   foilFx(card)    → { key, n, a: [sign, layout, 1, seed], stamp: { url, box, color } or null, mark: [x, y, size, sign] or null, sign -1 or -2: one of its own (largeSign), gild, plate }
//   FOILFX          the shader part: vec3 foiled(vec3 color, vec2 p, vec2 size, vec2 at, float m). It reads the card's picture too: uniform sampler2D map has to stand before it
//   maskOf(card)    → a promise for the outline of what's in the picture, { w, h, data }, or null
//   signSheet(card, size)   a canvas for the shader's `signs`: the energy symbols and balls, or the reverse holo sheet of the card's type: from 2011 to 2019 its signs (typesheet.js), for Scarlet & Violet its mosaic (mosaic.js), or the balls and symbols of special sets (balls.js)
//   foilView()      the same foil on a canvas of its own, for one opened card
//
// Real foil doesn't move: the pattern stands still on the card, and the angle decides which parts light up, and in which color.

import { getFile } from '../get.js';
import { ballSheet } from './balls.js';
import { cosmosSheet, layOf, starSheet, starsOf } from './cosmos.js'; const PIECE = v => v === 1 ? 'round' : v < 0 || v > 3 ? 'fine' : 'old';
import { ART } from './foilart.js';
import { isReverse, kindOf } from './foilkinds.js';
import { mosaicSheet } from './mosaic.js';
import { DRAWN, typeSheet } from './typesheet.js';

// Number in the shader → [key, name], in the order of foilart.js.
export const PATTERNS = [['none', ''], ...Object.entries(ART).map(([key, { name }]) => [key, name])];
const NUMBER = new Map(PATTERNS.map(([key], i) => [key, i]));
export const patternName = key => PATTERNS[NUMBER.get(key)]?.[1] ?? '';

// Which kind of foil a card has is written in foilkinds.js, one row for each kind.
export const patternOf = c => kindOf(c)?.[1] ?? 'none';

// The sheet of signs, eight in a row.
const SIGNS = ['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'colorless', 'dragon', 'fairy', 'ball', 'master', 'R', 'burst', 'love', 'quick', 'friend', 'dusk', 'bigball', 'bigmaster', 'emblem'];
const typeOf = c => { const t = c.tags?.find(t => /-type$/.test(t))?.slice(0, -5); return SIGNS.includes(t) ? SIGNS.indexOf(t) : -1; };

// Where the logo is stamped on a Pokémon card, as parts of the card; measured on scans of real ones. On other cards it keeps its distance to the picture's corner.
const STAMPS = {
  'Team Rocket Returns': [7, .654, .379, .912, .456], Deoxys: [8, .499, .4, .899, .457], Emerald: [9, .446, .411, .9, .461], 'Unseen Forces': [10, .733, .42, .901, .4645], 'Delta Species': [11, .634, .4105, .897, .4575],
  'Legend Maker': [12, .664, .397, .915, .4605], 'Holon Phantoms': [13, .701, .389, .907, .462], 'Crystal Guardians': [14, .664, .376, .905, .4595], 'Dragon Frontiers': [15, .6, .4005, .908, .4585], 'Power Keepers': [16, .65, .373, .899, .453],
};
const PICTURE = [.928, .467]; // the lower right corner of the picture on a Pokémon card of that time
const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h * 617 % 997 / 997; }; // 617: cards with product numbers one after the other are far apart

// Cards of the 30th Celebration have a stamp, Pikachu's head with a 30, printed flat on the foil. Where its middle is, in card widths: mostly at .871, .64; [how far down, the cards], with a minus on the left.
const THIRTY = [[-0.64, 712952, 696835, 714386], [0.7, 716515, 716516, 716517, 729919, 729918, 729917], [0.68, 716218, 716219, 716220, 717605, 717610, 714372, 716158, 716163, 716195, 716203, 716205], [0.73, 696683, 716223, 696685, 716225, 716226, 716227, 716228, 716229, 716230, 712953, 712954, 717603, 716232, 716233, 714373], [0.76, 716222, 716207], [0.79, 696684, 716224, 714360, 714358, 716231, 716210], [0.82, 717621], [0.81, 696686], [0.59, 716156, 716157, 716160, 716193, 716197, 716206], [0.75, 716159], [-0.68, 716161, 716194, 716196, 716198], [0.49, 716191], [0.8, 716202], [-0.76, 716204], [-0.65, 716208], [0.77, 716209]], NO_THIRTY = [712934, 716309, 712935, 712936, 716310, 712937, 716311, 712938, 716312, 712939, 712940, 712941, 716313, 696680, 696681, 712942, 712943, 712944, 712945, 712946, 712947, 712948, 716314, 716315, 696682, 716316, 712949, 712950, 716317, 716318, 716221, 696687, 696688, 717609, 717608, 717607, 716200];
// The 25 of Celebrations and of McDonald's in 2021 has the same shape and place. Found on every picture by comparing it with the one on Ho-Oh; photos show it's flat.
const TWENTYFIVE = [[-0.94, 250305], [-0.78, 250341], [-0.74, 250304], [-0.72, 250303], [-0.68, 250339], [-0.6, 250328, 250334, 250335], [0.54, 251094], [0.6, 250332, 250342, 250330, 250331, 251092, 248731], [0.66, 250333, 250340, 250336, 232318, 232320, 232321, 232326, 232328, 232329, 232332, 232333, 232335, 232336, 251088, 251091], [0.68, 250318, 250319, 250320, 250294, 250324, 250321, 250326, 250325, 250327, 250337, 250338], [0.7, 251093], [0.72, 250295], [0.74, 250323, 250322], [0.76, 250313], [0.78, 251090], [0.8, 250299], [0.88, 250307], [0.96, 251089, 251101], [1, 250306], [1.16, 250293]], TWENTYFIVE_TOO = [251088, 251089, 251090, 251091, 251092, 251093, 251094, 251101, 248731]; // and the promos from its boxes
const stamp25 = c => { if (!/^Celebrations|^McDonald's 25th/.test(c.set) && !TWENTYFIVE_TOO.includes(+c.pid)) return null; const y = TWENTYFIVE.find(([, ...ids]) => ids.includes(+c.pid))?.[0] ?? .64; return y < 0 ? [.142, -y] : [.868, y]; };
function stampOf(c) {
  const early = stamp25(c); if (early) return early;
  if (!/^30th Celebration/.test(c.set) || NO_THIRTY.includes(+c.pid)) return null; if (+c.pid === 716162) return [.664, .137]; if (+c.pid === 716199) return [.695, .135];
  const y = THIRTY.find(([, ...ids]) => ids.includes(+c.pid))?.[0] ?? .64; return y < 0 ? [.136, -y] : [.871, y];
}

export function foilFx(c) {
  const key = patternOf(c), a = [typeOf(c), 0, 1, hash(c.pid ?? c.id)], out = { key, n: NUMBER.get(key), a, stamp: null, mark: null, gild: 0, plate: 0 }, set = (c.set ?? '').replace(/^EX /, ''), rare = /^(Rare|Holo Rare)$/.test(c.rarity), rev = isReverse(c), v = c.variant ?? '';
  if (key === 'none') return out;
  if (key === 'energies') { a[1] = set === 'Hidden Legends' ? 1 : 0; if (rev && rare && c.sp?.length) { if (set === 'Hidden Legends' && a[0] >= 0) out.mark = [.55, .965, .36, a[0]]; if (/^FireRed/.test(set)) out.mark = [.595, .995, .574, 21]; } }
  if (key === 'glitter') { a[0] = c.area?.round ? 1 : 0; a[1] = c.area?.kind === 'full' ? /LEGEND/.test(c.name) ? 3 : /&/.test(c.name) ? 2 : 1 : 0; } // the e-Reader frame; full art, with a flat yellow frame
  if (key === 'confetti') a[1] = set === 'Trading Card Game Classic' ? 1 : 0;
  if (key === 'sheen' && c.area?.kind === 'full') a[1] = /\bEX\b/.test(c.name) ? 1 : /\bV\b/.test(c.name) || (c.d >= 202001 && c.d < 202303) ? (/\bV(MAX|STAR)?\b/.test(c.name) ? 2 : 3) : 0;
  if ((key === 'crosshatch' || key === 'mirror') && c.d < 201401 && c.tags?.includes('basic-energy')) a[1] = 1; // the ball and the bar with the name are flat
  else if (key === 'mirror' && c.d >= 201502 && c.d < 201702) a[1] = set !== 'Evolutions' ? 2 : c.tags?.includes('special-energy') ? 9 : 3;
  // Reverse holo Trainers and special Energy of 2007 to 2011: which bars are printed on white (fxHead)
  else if ((key === 'crosshatch' || key === 'mirror') && rev && c.d >= 200705 && c.d <= 201104 && c.sp?.length === 0) a[1] = c.tags?.includes('special-energy') ? (c.d < 201002 ? 5 : 6) : c.tags?.includes('trainer') ? (c.d < 201002 ? 4 : c.d < 201104 ? 7 : 8) : 0;
  if (key === 'sheen' && a[1] === 1) a[2] = !/\bEX\b/.test(c.name) || /^Double Crisis$/.test(set) ? 1 : /^(M|Mega|Primal) /.test(c.name) ? 3 : 2; // the fields that are flat there; Double Crisis has its text on the picture
  if (key === 'upright') a[1] = /Radiant Collection$/.test(set) ? 1 : 0;
  if (key === 'upright' && c.rarity === 'Secret Rare' && c.d < 201211) a[1] = c.area?.through ? 2 : c.area?.kind === 'full' ? 3 : 0;
  // The secret Pokémon of 2011 to 2013 have the sign of their type behind the text: smooth on Pikachu 115, ribbed on the shiny ones (photos and scans of Pikachu 115, Emboar 100 and Charizard 136). Not on Meowth 102.
  if (c.rarity === 'Secret Rare' && c.d >= 201104 && c.d < 201401 && c.sp?.length && a[0] >= 0 && (key === 'carved' || (key === 'upright' && a[1] < 3))) out.mark = [.493, 1.03, .0292, key === 'carved' || a[1] ? -2 : -1];
  if (key === 'carved') a[1] = c.area?.through ? 4 : c.area?.subject === 'foil' ? 3 : /Shiny Vault$/.test(set) && c.rarity !== 'Secret Rare' && c.sp?.length ? 2 : c.d < 201612 || (/Alternate Art/.test(set) && /\bEX\b|\bXY\d/.test(c.name)) ? 1 : 0;
  if (key === 'web' && set === 'Cosmic Eclipse' && c.rarity === 'Secret Rare') a[1] = 1;
  if (key === 'web' && c.rarity === 'Prism Rare') a[1] = 2;
  if (key === 'gold') a[1] = c.d < 201402 || c.d > 201912 ? 0 : c.d < 201612 ? 1 : 2;
  if (key === 'bigsign' && a[0] < 0) { const own = SIGNS.indexOf((/^(\w+) Energy/.exec(c.name ?? '')?.[1] ?? '').toLowerCase()); a[0] = own >= 0 && own < 11 ? own : 11; } // basic Energy: its own sign; Trainers: the ball
  if (key === 'balls') a[1] = set === 'Unseen Forces' ? 1 : 0;
  // Which cosmos: 0 the old one, 4 the finer one since Arceus and HeartGold & SoulSilver (no scan of those shows the old piece any more; elitefourum.com, topic 44165, posts 10 and 18), 1 the round one since Legendary Treasures' blisters of November 2013 (topics 12952 and 44165), -1 the finer one again, now on bare foil, since 2023 (topics 49697 and 60145, with a table of all cards: 24 of 2023 exist with both foils, Espathra 10, Paldean Wooper 41 and Rotom 70 only with the round one) and in the Prize Packs with older cards that came after it. On holos made for the e-Reader the code's lines in the border are foil: 2 left and below, 3 only below (scans).
  if (key === 'cosmos') a[1] = (c.d >= 202303 && !/^(491185|497061|512049)$/.test(c.pid)) || (+c.pid >= 515000 && /Play! Pok|Pixel/.test(c.variant)) ? -1 : c.d >= 201311 ? 1 : c.d >= 200911 ? 4 : rev || c.area?.kind === 'reverse' ? 0 : /^(Expedition|Aquapolis|Skyridge)/.test(set) ? 2 : /^(Sandstorm|Dragon)$/.test(set) || (set === 'Nintendo Promos' && c.d < 200410) ? 3 : 0;
  if (key === 'cosmos') { const o = layOf(c, a[3], PIECE(a[1])); out.lay = o.lay; if (o.mirrored) a[3] += 1; } // where the foil lies on the card
  if (key === 'starlight') { if (c.d > 201000) a[1] = 9; else { const o = starsOf(c, a[3]); out.lay = o.lay; a[1] = o.way; a[3] = o.skew; } } // 9: Evolutions, whose foil only looks like the old one
  if (key === 'rainbow' && /^(Expedition|Aquapolis|Skyridge)/.test(set)) a[1] = 2; // on their reverse holos too, as photos of Expedition show
  if (key === 'rainbow' && set === 'Neo Destiny') a[1] = 1;
  // The ball with the symbol on the holo Energy of Emerald, Holon Phantoms and Power Keepers is flat (scans): how big it is.
  if (/^(cosmos|rainbow)$/.test(key)) a[0] = !rev && c.d >= 200505 && c.d < 200703 && /^(Emerald|Holon Phantoms|Power Keepers)$/.test(set) && c.area?.kind === 'full' && / Energy\b/.test(c.name) ? (set === 'Emerald' ? .25 : .30) : 0;
  if (key === 'firework') a[1] = c.sp?.length === 0 ? 0 : 1; // the yellow frame around a Pokémon's picture stays flat
  // Gold Stars and crystal cards are foil under the text too, but weaker there: the box is printed more thickly (scans of Raikou, Rayquaza, Lugia and Charizard).
  if (/^(cosmos|rainbow)$/.test(key) && c.area?.kind === 'full' && c.area.subject && c.d >= 200301 && c.d < 200703 && c.sp?.length !== 0) a[2] = .28;
  if (key === 'symbols' && a[0] < 0) a[0] = 11;
  if ((key === 'symbols' || key === 'bigsign') && c.tags?.includes('special-energy')) { a[0] = 8; a[1] = key === 'symbols' && /^Double /.test(c.name) ? 2 : 1; if (key === 'bigsign' && c.area?.edge) a[2] = .922 / (c.area.edge[2] - c.area.edge[0]); } // special Energy: coins with the star of Colorless. 2: two signs at the top right; a[2]: how much of the border the picture shows
  if (key === 'chevron' && a[0] < 0) a[0] = SIGNS.indexOf(/^(\w+) Energy\b/.exec(c.name)?.[1].toLowerCase()); // basic Energy has its own type in the tiles
  if (key === 'tiles' && c.tags?.includes('special-energy')) { a[0] = 8; a[1] = 1; } // special Energy has the mosaic of Colorless, lower down and only behind the text
  if (key === 'chains' && c.tags?.includes('basic-energy')) a[1] = 1;
  if ((key === 'chevron' || key === 'tiles') && a[0] < 0) a[0] = 11;
  if (key === 'chevron') { a[1] = c.sp?.length ? 1 : c.tags?.includes('special-energy') ? 2 : c.tags?.includes('tool') ? .5 : 0; if (a[1] === 2) a[0] = 8; } // 1 a Pokémon card, with its two silver bars, 0 a Trainer, .5 a Pokémon Tool, which has a bar more, 2 special Energy
  if (key === 'parallel') {
    const which = [[/Master/, 12], [/Love/, 15], [/Quick/, 16], [/Friend/, 17], [/Dusk/, 18], [/Rocket/, 13], [/Energy|Symbol/, a[0] < 0 ? 11 : a[0]], [/./, 11]].find(([re]) => re.test(v))[1];
    a[0] = which; a[1] = /^(Black Bolt|White Flare)$|Energies$/.test(set) ? 0 : /^Prismatic/.test(set) ? 2 : 1;
    if (which === 11 || which === 12) a[0] = which + 8; // as printed on these cards
  }
  if (key === 'stars') a[1] = / ex\b/.test(c.name) ? 0 : 1; // 1: only the stars, in the foil
  if (key === 'gilt') a[1] = /^Mega Hyper/.test(c.rarity ?? c.type) ? 1 : 0; // gold all over with the Pokémon only faintly in it
  if (key === 'slant') a[1] = c.area?.kind === 'full' ? 1 : 0; // over a whole picture it darkens less
  if (/^(tiles|chains|plain|parallel)$/.test(key) && c.d >= 202303 && c.sp?.length) a[2] = c.tags?.includes('darkness-type') ? 3 : 2; // has the silver bar under the picture; 3: and white letters
  if (key === 'grooves') a[1] = (c.rarity ?? c.type) === 'Shiny Ultra Rare' || c.d > 202312 && c.d < 202403 && c.tags?.includes('shiny') ? 0 : (c.rarity ?? c.type) === 'Black White Rare' ? 1.25 : (c.rarity ?? c.type) !== 'Ultra Rare' || c.tera ? 1 : c.d < 202509 || !c.sp?.length ? 0 : 2; // grooves of a fingerprint; strokes on Special Illustration Rares and Tera Pokémon; woven since Mega Evolution
  if (key === 'dust') a[1] = c.tags?.includes('rainbow') || /Rainbow|Amazing/.test(c.rarity ?? '') || c.tags?.includes('amazing') ? 0 : 1; // the glitter has colors of its own on shiny and secret V and VMAX; on rainbow and Amazing Rares it's silver
  if (key === 'future') a[1] = /RGB/.test(c.rarity ?? '') ? 1 : 0; // the three Mew look smoother (photo of the red one)
  if (key === 'tera') a[1] = /^Mega /.test(c.name) ? 1 : / ex\b/.test(c.name) || set !== 'Scarlet & Violet Promos' ? 0 : 2; // 2: the grain of 1, only in the foil (Sprigatito 191)
  if (key === 'etched') a[1] = c.d >= 201104 && c.d < 201612 ? 1 : c.d >= 202002 && c.d < 202303 && !c.tags?.includes('gx') ? c.tags?.includes('gallery') ? 5 : c.tags?.includes('vstar') ? 4 : c.tags?.includes('vmax') || / Energy\b/.test(c.name) ? 3 : 2 : 0; // since 2020 (photos): ridges in waves on full arts, 3 straight and finer ones on Pokémon VMAX, 4 only grain on VSTAR, 5 faint ones in the galleries
  // Reverse holos since 2023: 1 a Trainer, 2 special Energy (fxPlate). The balls of Black Bolt and White Flare lie on top of the ink, so nothing hides them.
  if (c.d >= 202303 && c.area?.kind === 'reverse' && c.sp?.length === 0 && !(key === 'parallel' && !a[1])) out.plate = c.tags?.includes('special-energy') ? 2 : c.tags?.includes('trainer') ? 1 : 0;
  const s = rev && STAMPS[set];
  if (s) {
    const [n, l, t, r, b] = s, box = c.area?.box, dx = box ? box[2] - PICTURE[0] : 0, dy = box ? box[3] - PICTURE[1] : 0;
    // Their names and HP are gold foil: on every rare, in some later sets only on holo rares. 1 for dark letters, 2 for the white ones of Team Rocket's Dark Pokémon, 3 for a dark name and a white HP.
    const best = n === 13 || n > 14 ? c.rarity === 'Holo Rare' : rare;
    if (best && c.sp?.length) out.gild = /^Dark /.test(c.name) ? 2 : c.tags?.includes('darkness-type') ? 3 : 1;
    // The logo: 0 silver foil, 1 foil in its own colors, 2 in its colors but printed flat, as on most cards since Delta Species.
    out.stamp = { url: `https://assets.tcgdex.net/en/ex/ex${n}/logo.webp`, box: [l + dx, t + dy, r + dx, b + dy], color: n > 10 ? (best && n !== 12 && n !== 16 ? 1 : 2) : rare || n === 10 ? 1 : 0 };
  }
  return out;
}

// ── the signs ── Drawn once, 1024 × 512, and blurred a little: the shader cuts the blur at half, so the edge stays sharp at any size.
// The signs of the types, as paths in a box of 24, their middle at 12, 12.7: also those in the mosaic of Scarlet & Violet's reverse holos (mosaic.js).
const SIGN = {
  grass: 'M15 3.8C16.8 6.8 20 11 20 13.8C20 17 16.5 18.6 12.1 19.3V22.1H9.9L9.2 19.3C6 18.6 3.9 16.4 3.9 13.1C3.9 8.6 9 5.6 15 3.8zM13.7 5.9C12.9 7.2 12.2 8.3 11.7 9.5C10.8 8.9 9.6 8.7 8.2 9C9.4 9.1 10.4 9.5 11.3 10.4C10.9 11.2 10.7 11.9 10.5 12.6C9.4 11.6 7.9 11.3 6.2 11.7C7.8 11.9 9.2 12.5 10.2 13.8L10 15.3C8.6 14.4 7.1 14.3 5.6 14.9C7.2 15 8.8 15.5 10 16.6C10 17.8 10.2 19 10.6 20C11 19 11.1 18 11.1 16.9C13 15.8 15.2 15.2 17.6 15.1C15.4 14.3 13.1 14.5 11 15.6L11.1 13.3C13.2 12.2 15.5 11.9 17.9 12.2C15.7 11.2 13.5 11.3 11.3 12.2C11.5 11.4 11.7 10.8 12 10.1C13.5 9.4 15.2 9.1 17 9.2C15.4 8.7 13.9 8.7 12.4 9.2C12.9 8.1 13.3 7 13.7 5.9z',
  fire: 'M11 4C13.3 4.6 14.9 7.6 15 12.4C16.5 12.3 18 11.3 18.6 9.6C20.1 11.8 19.4 14.2 16.2 16.1C18 15.9 19.6 15.2 20.6 14.1C20.3 18.8 16.6 22.2 12 22.2C7.6 22.2 4.2 19.2 3.8 15.4C4.6 16 5.4 16.5 6.2 16.9C3.9 13.4 4.5 10 7.6 7.9C6.4 10 6.6 11.8 7.8 13.2C7.4 10.2 8.8 8.7 10.2 7.7C11.4 6.8 11.7 5.5 11 4zM12.2 13.5C10.5 14 9.7 15.2 10.4 16.5C10.8 17.2 10.8 17.6 10.7 18C10.3 17.3 9.7 16.9 8.9 16.8C9.4 18 8.6 18.8 8.7 19.7C8.9 20.6 10.4 21 12 21C13.6 21 15 20.7 15.1 19.8C15.1 19 14.1 18.7 14.2 17.5C14.3 16.9 14.6 16.5 15 16.2C14.1 16.3 13.5 16.6 13 17.1C12.9 15.8 11.4 15.4 12.2 13.5z',
  water: 'M18.9 6.5C13.5 6.7 9.8 8.3 7.2 10.4C5.2 12 4.1 14.2 4.1 16.2C4.1 19.5 7 21.3 11.5 21.3C15.3 21.3 17.8 19.4 17.8 16.8C17.8 13.4 14 12.6 14 9.7C14 8.2 15.7 7.1 18.9 6.5zM7.9 18.7C8 17.6 9.8 17.6 11 18.4C12 19 12.6 19.7 12.4 20.1C11 20.6 8 20.2 7.9 18.7z',
  lightning: 'M13.7 3.7L11.7 10.6L18.3 8.7L10.7 21.8L13.1 12.8L5.6 15z',
  psychic: 'M2.8 13C5.5 8.5 8.3 6 12 6S18.8 8.5 21.3 13C18.8 17.3 15.8 19.4 12 19.4S5.3 17.3 2.8 13zM4.6 13C6.6 16.2 9.1 17.7 12 17.7S17.4 16.2 19.4 13C18 10.8 16.3 9.2 14.2 8.2C15.5 9 16.4 10.8 16.4 12.6C16.4 15 14.6 16.9 12 16.9S7.4 15 7.4 12.6C7.4 10.9 8 9.3 9 8.2C7.4 9.3 6 10.9 4.6 13zM12 10.3C12.4 11.6 11.5 12.8 10.1 12.8A2 2 0 1 0 12 10.3z',
  fighting: 'M5.2 6.1h2a.5.5 0 0 1 .5.5v4.8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5-.5V6.6a.5.5 0 0 1 .5-.5zM9 5.1h2.1a.5.5 0 0 1 .5.5v5.8a.5.5 0 0 1-.5.5H9a.5.5 0 0 1-.5-.5V5.6a.5.5 0 0 1 .5-.5zM12.9 5.1H15a.5.5 0 0 1 .5.5v5.8a.5.5 0 0 1-.5.5h-2.1a.5.5 0 0 1-.5-.5V5.6a.5.5 0 0 1 .5-.5zM16.8 6.1h2a.5.5 0 0 1 .5.5v4.8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5-.5V6.6a.5.5 0 0 1 .5-.5zM5.2 13.1H11.6a.5.5 0 0 1 .5.5V15.2C12.1 15.9 11.6 16.1 10.6 16.1C9.3 16.1 8.9 16.7 8.9 17.8C8.9 18.7 8.5 19.1 7.7 19.1H5.2a.5.5 0 0 1-.5-.5V13.6a.5.5 0 0 1 .5-.5zM13.7 13.1H18.8a.5.5 0 0 1 .5.5V18.6a.5.5 0 0 1-.5.5H16.6C16 19.1 15.8 19.5 15.8 20.3C15.8 21.1 15.5 21.4 14.8 21.4H9.2C8.7 21.4 8.6 21 8.7 20.4C8.8 19.9 9.2 19.8 9.5 19.5C10.3 18.8 9.9 17.9 10.4 17.3C10.9 16.8 11.5 17 12.2 16.7C12.9 16.4 13.2 16 13.2 15.2V13.6a.5.5 0 0 1 .5-.5z',
  darkness: 'M9.3 6.1C6.3 7 4.2 9.7 4.2 12.9C4.2 16.8 7.7 19.7 12 19.7S19.8 16.8 19.8 12.9C19.8 9.7 17.7 7 14.7 6.1A3.4 3.4 0 1 1 9.3 6.1z',
  metal: 'M6 6.2H8.9L9.8 8H7L5.8 10.4L7.1 12.9H4.8L3.6 10.4zM18 6.2H15.1L14.2 8H17L18.2 10.4L16.9 12.9H19.2L20.4 10.4zM9.1 16.8L8 18.4L9.3 21H14.7L16 18.4L15 16.8L13.6 19H10.4zM8.2 10.1H15.9L12 17z',
  colorless: 'M12 3.8Q12.7 8 13.6 9.5Q16.5 9.6 19.7 8.3Q17 10.6 15.9 12.7Q17 15 19.7 17.2Q16.5 15.9 13.6 16Q12.7 17.5 12 21.7Q11.3 17.5 10.4 16Q7.5 15.9 4.3 17.2Q7 15 8.1 12.7Q7 10.6 4.3 8.3Q7.5 9.6 10.4 9.5Q11.3 8 12 3.8z',
  fairy: 'M11.75 4.6C12.2 6.9 13.4 7.8 16.7 7.9C13.9 9 12.6 11.4 11.75 15.5C10.9 11.4 9.6 9 6.8 7.9C10.1 7.8 11.3 6.9 11.75 4.6zM6.2 6.3C2.6 8.6 1.9 14 5 17.3C6.8 19.3 9 20.6 11.5 21.2C11.6 17.8 10.4 16.2 8 14.8C5 13.1 4 10.2 6.2 6.3zM17.3 6.3C20.9 8.6 21.6 14 18.5 17.3C16.7 19.3 14.5 20.6 12 21.2C11.9 17.8 13.1 16.2 15.5 14.8C18.5 13.1 19.5 10.2 17.3 6.3z',
  dragon: 'M17.5 8.8C15.5 6 13.2 5 10.6 5C6.7 5 4.1 7.8 4.1 11.4C4.1 16.2 8.8 20.5 14 20.5C16.7 20.5 18.7 19.2 19.4 17.2L10 9C10.3 11 10.8 13 11.5 15.1C9.3 13.8 7.9 11.8 7.9 9.9C7.9 7.8 9.6 6.5 12 6.5C14.2 6.5 16 7.2 17.5 8.8zM12.9 13.6L15.9 15.9L13.4 15.6z',
};
const CELL = 128, ACROSS = 8, DOWN = 4;
let sheet;
// How each of SIGNS is drawn on g, in a box of 24.
function drawings(g) {
  g.lineCap = g.lineJoin = 'round';
  const fill = (d, on = 1) => { g.fillStyle = on ? '#fff' : '#000'; g.fill(new Path2D(d), 'evenodd'); }, line = (d, w = 1.5, on = 1) => { g.strokeStyle = on ? '#fff' : '#000'; g.lineWidth = w; g.stroke(new Path2D(d)); };
  const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, star = (n, R, r, turn = 0) => 'M' + [...Array(n * 2)].map((_, i) => { const a = (i / n + turn) * Math.PI, k = i % 2 ? r : R; return `${(12 + Math.sin(a) * k).toFixed(2)} ${(12 - Math.cos(a) * k).toFixed(2)}`; }).join('L') + 'z';
  const ball = (top = '') => { line(disc(12, 12, 9.6), 1.7); line('M2.500 12h6M15.500 12h6', 1.7); line(disc(12, 12, 3.3), 1.7); if (top) line(top, 1.5); };
  // Read off the averaged scans of Ascended Heroes and Prismatic Evolutions, which have them printed large: there they fill a disc around 12, 12.7 with radius 11.
  const disc12 = (...paths) => { g.translate(0, -.7); for (const d of paths) fill(d); }, real = d => { g.translate(12, 12); g.scale(1.15, 1.15); g.translate(-12, -12.7); fill(d); };
  const BARS = 'M1.2 10.9H7.66A4.7 4.7 0 0 1 16.34 10.9H22.8L23 12H15.43A3.5 3.5 0 0 0 8.57 12H1zM1 13.4H8.57A3.5 3.5 0 0 0 15.43 13.4H23L22.8 14.5H16.34A4.7 4.7 0 0 1 7.66 14.5H1.2zM9.9 12.7a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0z', BALL = 'M1.2 10.9H7.66A4.7 4.7 0 0 1 16.34 10.9H22.8L23 12H15.43A3.5 3.5 0 0 0 8.57 12H1zM1 13.4H8.57A3.5 3.5 0 0 0 15.43 13.4H23L22.8 14.5H16.34A4.7 4.7 0 0 1 7.66 14.5H1.2zM9.9 12.7a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0zM2.6 15.8H6.98A5.9 5.9 0 0 0 17.02 15.8H21.4A9.9 9.9 0 0 1 2.6 15.8z';
  return {
    ...Object.fromEntries(Object.entries(SIGN).map(([k, d]) => [k, () => real(d)])),
    ball() { ball(); }, master() { ball('M9.600 7V3.900l2.400 2 2.400-2V7'); fill(disc(6.300, 7, 1.700)); fill(disc(17.700, 7, 1.700)); },
    R() { disc12('M2.4 3.8H15C19 3.8 21.4 6.5 21.4 10C21.4 13 20.3 15 18.5 16L21.3 22.2H15.8L12.7 17H8.1V22.2H2.4zM8.1 8.9V11.9H13.6A1.5 1.5 0 0 0 13.6 8.9z'); },
    burst() { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + .17 * (i % 3), r = [10.5, 7, 8.8][i % 3], s = 2.200; line(`M${12 + Math.sin(a) * s} ${12 - Math.cos(a) * s}L${12 + Math.sin(a) * r} ${12 - Math.cos(a) * r}`, .8); } fill(disc(12, 12, 1.4)); },
    emblem() { fill('M1.68 8.2A11 11 0 0 1 22.32 8.2H18.34A7.39 7.39 0 0 0 5.66 8.2z'); fill('M1.68 15.8A11 11 0 0 0 22.32 15.8H18.34A7.39 7.39 0 0 1 5.66 15.8z'); fill('M1.06 10.85H22.94V13.15H1.06z'); fill(disc(12, 12, 4.18)); },
    bigball() { disc12(BALL); }, bigmaster() { disc12(BALL, 'M2.4 7.4C2.2 5.5 4.5 3.2 7.5 2.9C7.8 5 5 7.9 2.4 7.4zM21.6 7.4C21.8 5.5 19.5 3.2 16.5 2.9C16.2 5 19 7.9 21.6 7.4zM10 6L11.1 3.2L12 4.7L12.9 3.2L14 6H12.9L12.6 5L12 5.9L11.4 5L11.1 6z'); }, friend() { disc12(BALL, 'M11 4.1a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM9.4 7.2C7.6 6.8 6.6 5.3 7.2 4.6C8.2 4 9.3 5.2 9.4 7.2zM14.6 7.2C14.7 5 15.8 4 16.8 4.5C17.6 5.5 16.4 7 14.6 7.2zM6.9 9.2C5 9.5 3.5 8.6 3.8 7.7C4.3 7 6 7.5 6.9 9.2zM17 9.2C18 7.5 19.6 7 20.2 7.7C20.5 8.7 19 9.5 17 9.2z'); }, love() { disc12(BALL, 'M8.2 10.3C6.2 8.7 5.5 6.5 6.3 4.7C7.4 2.7 10.4 2.9 12 3.8C13.6 2.9 16.6 2.7 17.7 4.7C18.5 6.5 17.8 8.7 15.8 10.3L15 9.4C16.7 8 17.3 6.5 16.7 5.2C15.9 3.9 13.6 4.1 12 4.9C10.4 4.1 8.1 3.9 7.3 5.2C6.7 6.5 7.3 8 9 9.4zM11.4 6.6a.6 .95 0 1 0 1.2 0a.6 .95 0 1 0-1.2 0z'); },
    quick() { disc12(BARS, 'M7.8 3.8L9.6 6.2L12 4.5L14.3 6.2L16.2 3.8L19.8 6.6L17.6 8.6L18.8 9.6H17.02A5.9 5.9 0 0 0 6.98 9.6L4.2 6.6zM5.2 15.8L6.4 16.8L4.2 18.8L7.8 21.6L9.6 19.3L12 21L14.3 19.3L16.2 21.6L19.8 18.8L17.6 16.8L18.8 15.8H17.02A5.9 5.9 0 0 1 6.98 15.8z'); }, dusk() { disc12(BARS + 'M10.75 12.7a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0-2.5 0z', 'M6.6 9.8A5.47 5.47 0 0 1 17.4 9.8H17A5.9 5.9 0 0 0 7 9.8zM6.6 15.6A5.47 5.47 0 0 0 17.4 15.6H17A5.9 5.9 0 0 1 7 15.6zM8.7 3.5Q12 2.2 15.3 3.5Q12 4.9 8.7 3.5zM8.7 22Q12 20.5 15.3 22Q12 23.3 8.7 22zM2.7 9.8H4.7L3.6 7.4zM19.3 9.8H21.3L20.4 7.4zM2.7 15.8H4.7L3.8 18.1zM19.3 15.8H21.2L20.2 18z'); },
  };
}
// One sign alone, as it was drawn from 2011 to 2019, for the large ones behind the text. Its box of 24 fills the canvas; blurred a little, like the sheet.
const large = new Map();
function largeSign(type) {
  if (large.has(type)) return large.get(type);
  const c = document.createElement('canvas'), W = c.width = c.height = 512, g = c.getContext('2d'), p = new Path2D(DRAWN[type] ?? SIGN[type]); g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.setTransform(W / 24, 0, 0, W / 24, 0, 0); g.fillStyle = '#fff'; g.fill(p, 'evenodd'); g.globalCompositeOperation = 'lighten'; g.lineJoin = 'round';
  for (const [w, v] of [[.30, 51], [.18, 89]]) { g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = w; g.stroke(p); } // the edge outside, falling from half
  large.set(type, c); return c;
}
export function signSheet(c, W) {
  const x = c && foilFx(c), [n, kind] = x?.a ?? []; if (x?.key === 'tiles') return mosaicSheet(SIGNS[n], SIGN[SIGNS[n]], W);
  if (x?.key === 'symbols' || x?.key === 'bigsign') return typeSheet(x.key === 'symbols' ? 'stickers' : 'large', kind ? 'coin' : SIGNS[n], SIGN[SIGNS[n]], W);
  if (x?.key === 'cosmos') return cosmosSheet(PIECE(kind), W); if (x?.key === 'starlight' && kind < 9) return starSheet(W);
  if (x?.key === 'parallel') return ballSheet(kind, kind === 1 ? SIGNS[n] : n === 20 ? 'Master Ball' : 'Poké Ball', g => { if (n < 11) g.scale(1 / 1.15, 1 / 1.15); g.translate(-12, -12); drawings(g)[SIGNS[n]](); }, W);
  if (x?.mark?.[3] < 0) return largeSign(SIGNS[n]);
  if (sheet) return sheet;
  sheet = document.createElement('canvas'); sheet.width = CELL * ACROSS; sheet.height = CELL * DOWN;
  const g = sheet.getContext('2d', { willReadFrequently: true }), DRAW = drawings(g); g.fillStyle = '#000'; g.fillRect(0, 0, sheet.width, sheet.height);
  SIGNS.forEach((s, i) => { g.setTransform(4, 0, 0, 4, i % ACROSS * CELL + 16, Math.floor(i / ACROSS) * CELL + 16); DRAW[s](); }); g.setTransform(1, 0, 0, 1, 0, 0);
  const pic = g.getImageData(0, 0, sheet.width, CELL * DOWN), d = pic.data, w = sheet.width, h = CELL * DOWN; let a = new Uint8Array(w * h), b = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4];
  // Two rounds of a box blur, each along x and then along y.
  const R = 2, blur = (s, t, n, step, m, next) => { for (let j = 0; j < m; j++) { let sum = 0; const o = j * next; for (let i = -R; i <= R; i++) sum += s[o + Math.max(0, i) * step]; for (let i = 0; i < n; i++) { t[o + i * step] = sum / (2 * R + 1); sum += s[o + Math.min(n - 1, i + R + 1) * step] - s[o + Math.max(0, i - R) * step]; } } };
  for (let k = 0; k < 2; k++) { blur(a, b, w, 1, h, w); blur(b, a, h, w, w, 1); }
  for (let i = 0; i < a.length; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = a[i];
  g.putImageData(pic, 0, 0);
  return sheet;
}

// ── outlines ── On most holos the Pokémon itself is printed over opaque white, and only what's behind it is foil (area.subject in ../foil.js). data/masks/<group>.json
// has a small outline for each of a group's cards, 0.15 KB each, read when the first card of that group shows. A card without one shines all over.
// Its first letter is its size: W, the picture, or T, the whole card. The small ones are half as large, as all of them once were.
const SIZES = { w: [96, 64], t: [64, 90], W: [192, 128], T: [128, 180] };
// How likely a point is part of the subject, given the ten before and above it. Counted on all outlines (build/masks.js), as letters from # to b.
export const ODDS = '];U=M4K9C2D3C)B0#$1#-.C.8$3#:#<#C@C@C>C;C9C:C8C8.-C67-C3:*C,?(C&^;[EM=M?CCA9FCD87C4)=C=3>C9*CC9$]?aAO5S<CCJ4L8M6H5Q4E7H/H5N/K.J(^<[AX:P>L;K9I2G7=CCCCCCC<)7+7#7#C=CDC;CJC:CCC=C<CCCHCCCCD7C:?&C&[C]GZCVFQCM?KCI=CCCCCCCCCC96:;7$MHQBH@N@CCH@L5J;CCH:CCC=I=F6D,J(^CSBN=HHCCCCCCCC9,=-<5C7;.;0<.=.CCCCCCCCCCCCCCCCC;C;=:C:7+C,?+C*UCUEJCCCCCCCCCCC?C:2CCC;CC:4CC=6CCCHCCCCCCCCCCCCF?K;CCC9H=H-H;C%]=S?X3W>V>L?Q6L;G/K:I;CC?(A0=#=#C=CCCCCCCCCCCCCCOAHDMACEF6C6>(C(WCYFTCWCICQNOCVCHCG=HCCCCC?1B=>,HCHACCCCCCCCCCCHO=SBKCCCF<O7E0M)]CTBP9N8CCH=E4C7=CCCCCCCCCCCCCCCaJCESCC@CCC;K<C=?1C1?3C5?-C1?2C-_C]FNCP@?C@8DCD/CCCCCCCCCCCCHCCCbEbGYF]AK=K:OAL:G5O3A4H0C2Q*D+D(aCHHVCCCLCHHK7H8CCCCCCCCCCCCCCCCQCCCOMCCHCCCRGC@CCCCCCCCC;C;3.C2[CYHTCSKKCOCLCJ?CCCCCCCCCCCC;C=CUNWJTLUJKCPJTIWDCCC:CCCCH=C3A3E)^=ZAO:L>HCCCJCCCG6I7HCC=C:C8D6;8aLCLSFCHCCCCCCCCF8C;D8C:>,C/?&C*bCaFOCM=CCCCCCCCHCHCCCCCECHCCCHCbNbLYKZECCCCJCHHM=Q<G>P9E1J,D-H(^<X?X7P<T=KEQ3Q;N6N9SCHCI4G5D%D+aJCGZKHJSHCC]RCJP@HANBC=G5H3@*H(aH]GXC^HTCWLPC]VRCLCPCDCICGCECFCbKbKbMaNXMXWaRa_UBZBQ@VDN9P7F/I)';
export const near = (a, w, x, y) => { const v = (X, Y) => X < 0 || Y < 0 || X >= w ? 0 : a[Y * w + X]; return v(x - 1, y) | v(x - 2, y) << 1 | v(x + 2, y - 1) << 2 | v(x + 1, y - 1) << 3 | v(x, y - 1) << 4 | v(x - 1, y - 1) << 5 | v(x - 2, y - 1) << 6 | v(x + 1, y - 2) << 7 | v(x, y - 2) << 8 | v(x - 1, y - 2) << 9; };
export const chance = c => 1 / (1 + Math.exp((ODDS.charCodeAt(c) - 66.5) / 4)); // that it's 1
// The outline from its text: an arithmetic code, 32 bits at a time.
export function outlineOf(text, w, h) {
  const b = atob(text), a = new Uint8Array(w * h); let lo = 0, hi = 0xffffffff, code = 0, n = 0; const next = () => { code = (code * 256 + (n < b.length ? b.charCodeAt(n) : 0)) % 0x100000000; n++; }; for (let i = 0; i < 4; i++) next();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const mid = lo + Math.floor((hi - lo) * chance(near(a, w, x, y))); if (code <= mid) { a[y * w + x] = 1; hi = mid; } else lo = mid + 1; while (Math.floor(lo / 0x1000000) === Math.floor(hi / 0x1000000)) { lo = lo * 256 % 0x100000000; hi = (hi * 256 + 255) % 0x100000000; next(); } }
  return a;
}
const groups = new Map(), outlines = new Map();
export function maskOf(c) {
  const { gid, pid, area } = c; if (!area?.subject || !gid) return Promise.resolve(null);
  if (!outlines.has(pid)) {
    if (!groups.has(gid)) groups.set(gid, getFile(`data/masks/${gid}.json`, r => r.json()).catch(e => { groups.delete(gid); throw e; }));
    outlines.set(pid, groups.get(gid).then(all => { const t = all[pid]; if (!t || /t/i.test(t[0]) !== (area.at[3] - area.at[1] > .9)) return null; const [w, h] = SIZES[t[0]], data = outlineOf(t.slice(1), w, h); for (let i = 0; i < data.length; i++) data[i] *= 255; return { w, h, data }; }).catch(() => { groups.delete(gid); outlines.delete(pid); return null; }));
  }
  return outlines.get(pid);
}
// How it counts in the shader. The big flakes of cracked ice and confetti show through a little.
export const maskedAs = c => c.area.subject === 'foil' ? 2 : c.area.through ?? ART[patternOf(c)]?.through ?? 1.04;

// ── the shader ── u: a point of the card, in card widths from its top left. H: from there to the light, also in card widths, flattened far away.
// Each pattern gives the light it sends back (rgb) and its own tone when nothing shines on it (a, 1 for none).
export const FOILFX = `
  #ifdef GEM
  uniform vec4 gem, gem2;
  #endif
  #ifdef LOUD
  uniform vec2 loud; // as at the end of foiled
  #define fxSay step(1.05, loud.x) // 1 where a small picture has to say which ball or symbol it is: less glitter on the small balls, so that one sees the M, and a darker mirror around the large ones
  #else
  #define fxSay 0.
  #endif
  uniform float gild, plate, stampColor, masked; uniform vec4 fxa, stampBox, mark, lay; uniform sampler2D signs, stamp;
  float fxSilver = 1.; // where the silver of loud lies on a dark card (parallel): only on the ball
  vec3 fxTop = vec3(0.); // light of what's pressed on top of the ink: that shines everywhere, also where the print is solid
  float fxHalf = 0.; // how much of the bare foil in the right half of Ancient and Future cards is here (foilAt)
  float fxK = 1., fxW; // screen pixels to one of the card's, for soft edges; the card's width in screen pixels
  float fxH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float fxDown(float a, float b, float x){ return 1. - smoothstep(b, a, x); }
  // Cards for the e-Reader: the lines in the yellow border are bare foil (x; left: also those on the left), and the e in the corner is foil under blue ink (y). z: how much the ink takes from the light there, which bare foil doesn't have. (photos of nine reverse holos of Expedition and of Flareon H7)
  vec3 fxCode(vec3 c, vec2 u, float left){ float ink = max(c.r, max(c.g, c.b)), words = max(smoothstep(.62, .72, u.y), fxDown(.16, .11, u.y)), dark = max(fxDown(.70, .54, c.g), smoothstep(.45, .62, c.b));
    left *= step(.018, u.x) * step(u.x, .112) * step(.03, u.y) * (1. - step(.335, u.y) * step(u.y, .79)) * step(u.y, 1.262); float below = step(1.325, u.y) * step(.45, u.x) * step(u.x, .985) * step(u.y, 1.387), e = step(.008, u.x) * step(u.x, .172) * step(1.277, u.y) * step(u.y, 1.372);
    return vec3(max(left, below) * dark, e * dark, mix(.55 + .45 * smoothstep(.16, .50, ink), .12 + .72 * smoothstep(.32, .80, ink), words)); }
  vec3 fxSpec(float t){ vec3 k = clamp(abs(fract(t + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); return k * .9 + .1; }
  float fxLit(float x, float w){ return smoothstep(1. - w, 1., abs(fract(x) * 2. - 1.)); }
  float fxNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fxH(i), fxH(i + vec2(1., 0.)), f.x), mix(fxH(i + vec2(0., 1.)), fxH(i + 1.), f.x), f.y); }
  // Glitter: fine round glints, n to a card's width, most of them faint. On average .2, at any size.
  float fxDust(vec2 u, float n){ n = min(n, fxW * .42); vec2 p = u * n; p.x += .5 * mod(floor(p.y), 2.); vec2 i = floor(p); float a = fxH(i + 5.), b = fxH(i + 2.3), px = .7 * n / fxW, e = length(p - i - .5 - (vec2(b, fract(b * 7.3 + a)) - .5) * .2); a *= a; return 1.8 * a * a * fxDown(.42 + px, max(0., .42 - px), e); }
  float fxTri(vec2 p, vec2 a, vec2 b, vec2 c){ vec2 x = normalize(b - a), y = normalize(c - b), z = normalize(a - c); return min(min(x.x * (p.y - a.y) - x.y * (p.x - a.x), y.x * (p.y - b.y) - y.y * (p.x - b.x)), z.x * (p.y - c.y) - z.y * (p.x - c.x)); } // how far inside a triangle (corners the way a clock goes, y down)
  mat2 fxTurn(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  // One sign of the sheet; q runs from -.5 to .5 over it, px is its width in pixels.
  float fxSign(vec2 q, float i, float px){
    vec2 k = clamp(q, -.6, .6); float w = clamp(7. / px, .05, .45), row = floor(i / 8. + .01);
    float s = texture2D(signs, vec2((i - row * 8. + .5 + k.x * .75) / 8., 1. - (row + .5 + k.y * .75) / 4.)).r;
    return smoothstep(.5 - w, .5 + w, s) * step(max(abs(q.x), abs(q.y)), .56);
  }
  // A sign as a line drawing: x how much of it lies here, y its outline, w wide (as a part of the sign).
  vec2 fxEdge(vec2 q, float i, float px, float w){
    vec2 k = clamp(q, -.6, .6); float row = floor(i / 8. + .01), s = texture2D(signs, vec2((i - row * 8. + .5 + k.x * .75) / 8., 1. - (row + .5 + k.y * .75) / 4.)).r, d = min(.40, w * 8.), soft = clamp(9. / px, .04, .45), here = step(max(abs(q.x), abs(q.y)), .56);
    return vec2(smoothstep(.5 - soft, .5 + soft, s), (1. - smoothstep(max(0., d - soft), d + soft, abs(s - .5))) * min(1., 1.3 * d / soft)) * here;
  }
  // From the nearest point of a grid of rows that needn't be upright: a and b lead to its neighbors.
  vec2 fxRow(vec2 v, vec2 a, vec2 b){ float d = a.x * b.y - a.y * b.x; vec2 n = floor(vec2(v.x * b.y - v.y * b.x, a.x * v.y - a.y * v.x) / d + .5); return v - n.x * a - n.y * b; }
  // What's printed in white or silver on a reverse holo lies on top of the foil: the bars, the Energy's circles. Colorless cards (8) are white all over and foil all the same.
  float fxDark(vec2 a, vec2 b){ vec4 d = texture2D(map, vec2(a.x, 1. - a.y * .7159)) - texture2D(map, vec2(b.x, 1. - b.y * .7159)); return step(1.1, d.r + d.g + d.b); } // 1 where the card's picture is much darker at b than at a
  float fxFlat(vec3 c, vec2 u){ float lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)); return smoothstep(.74, .88, lo) * smoothstep(.80, .91, lo / max(hi, .01)) * (1. - step(7.5, fxa.x) * step(fxa.x, 8.5)) * step(-.5, fxa.x) * max(step(.69, u.y), max(step(u.y, .16), step(.42, abs(u.x - .5)))); }
  // On basic Energy: the ball in the middle and the bar above it, but not its letters. The white rays let less through.
  float fxBall(vec3 c, vec2 u){ float lo = min(c.r, min(c.g, c.b)); return max(fxDown(.245, .239, length(u - vec2(.5, .868))), max(step(u.y, .128) * smoothstep(.45, .72, lo), .55 * smoothstep(.70, .95, lo))); }
  // Ink on metal: light goes through it twice, so colors get deeper where it shines, not grayer.
  // Trainers and special Energy, reverse holo: the bars that aren't foil. fxa.y 4: Trainers of Diamond & Pearl to Arceus, the field with the word TRAINER, but not its letters. 5: special Energy of that time, the whole bar at the top but the word ENERGY. 6: special Energy of HeartGold & SoulSilver,
  // the bar from the slant on, and the one at the bottom. 7: Trainers of that time, the bar from the slant on. 8: Trainers of Black & White, the bar from the slant on, the name and the rule at the bottom. (scans of Energy Search 117, Roseanne's Research, Cynthia's Feelings, Darkness Energy 119, 99 and 86, Double Colorless Energy 103, Energy Switch 91 and 94, crystalcommerce.com)
  float fxHead(vec3 c, vec2 u){ if (fxa.y < 3.5 || fxa.y > 8.5) return 0.; float l = dot(c, vec3(.3, .59, .11)), bar = step(.036, u.y) * fxDown(.133, .129, u.y);
    if (fxa.y < 4.5) { float e = .645 - .080 * smoothstep(.055, .134, u.y); return bar * fxDown(e + .003, e - .003, u.x) * (1. - .45 * fxDown(.030, .018, abs(u.y - .091)) * smoothstep(.055, .080, u.x) * fxDown(.540, .400, u.x)); }
    if (fxa.y < 5.5) return bar * (1. - step(u.x, .455) * fxDown(.80, .62, l));
    if (fxa.y < 6.5) { float e = .590 - .140 * smoothstep(.045, .128, u.y); return max(bar * smoothstep(e - .003, e + .003, u.x), smoothstep(1.281, 1.285, u.y) * step(u.y, 1.352)); }
    if (fxa.y < 7.5) { float e = .618 - .105 * smoothstep(.050, .124, u.y); return step(.040, u.y) * fxDown(.127, .123, u.y) * smoothstep(e - .003, e + .003, u.x); }
    vec2 q = abs(u - vec2(.5, .180)) - vec2(.435, .038), r = abs(u - vec2(.5, 1.245)) - vec2(.430, .055); float e = .690 - .125 * smoothstep(.045, .120, u.y), tab = step(.040, u.y) * fxDown(.133, .129, u.y) * smoothstep(e - .003, e + .003, u.x); return max(tab, max(fxDown(.002, -.002, max(q.x, q.y)), fxDown(.002, -.002, max(r.x, r.y)))); }
  vec3 fxDeep(vec3 c, float k){ vec3 s = c / max(max(c.r, max(c.g, c.b)), .01); return mix(vec3(1.), s * s, k); }
  // Rainbow streaks at odd distances from the light, as on mirror foil.
  vec3 fxBeams(float x, float w){ float i = floor(x), r = fxH(vec2(i, 3.1)), k = (fract(x) - .32 - .36 * r) / (w * (.55 + .7 * r)), b = max(0., 1. - k * k); return fxSpec(.38 + .42 * k) * b * (.35 + .65 * fxH(vec2(i, 7.7))); }
  // Level sheen: the whole rainbow from blue down to green once every pitch, brightest from red to green, finely brushed upright.
  vec3 fxLevels(vec2 u, vec2 H, float pitch){ float x = (.025 * sin(u.x * 5. + 1.) - H.y) / pitch + .72, t = fract(x), b = smoothstep(.34, .54, t) * (1. - smoothstep(.74, .98, t)) + .34 * smoothstep(.98, 1.06, t + step(t, .3)) * (1. - smoothstep(1.06, 1.26, t + step(t, .3))), hair = mix(fxNoise(vec2(u.x * 170., u.y * 9.)), .5, clamp(170. / fxW * 1.6 - .3, 0., 1.)); return mix(fxSpec(.50 + t), vec3(1.), .14) * (.05 + .95 * b) * (.76 + .48 * hair); }
  // As fxH, for fine grids: on those its own numbers make little rings.
  float fxSand(vec2 i){ return fxH(vec2(fxH(i + 1.3) * 17.7, fxH(i.yx + 5.9) * 31.3)); }
  // Bands of light, white in the middle, blue on one side and orange on the other, dark between them. x: how far along, a band for every 1; w: half as wide.
  vec3 fxGleam(float x, float w){ float i = floor(x), r = fxH(vec2(i, 3.1)), k = (fract(x) - .36 - .28 * r) / (w * (.62 + .60 * r)), b = max(0., 1. - k * k); return mix(fxSpec(k < 0. ? .50 - .15 * k : .15 - .12 * k), vec3(1.), .06 + .58 * exp(-k * k * 11.)) * b * (.45 + .55 * fxH(vec2(i, 7.7))); }
  // Grooves like those of a fingerprint, 265 to a card's width, in waves .155 long: Ultra Rares of Scarlet & Violet (photo of Absol ex 214, Obsidian Flames). x: the groove, 0 to 1, y: which way it leans there, -1 to 1.
  vec2 fxPrint(vec2 u){ float a = u.x * 40.5 + 3.4 * fxNoise(u * vec2(1.7, 2.9) + fxa.w * 9.), k = (u.y + .026 * sin(a) + .012 * fxNoise(u * 6. + 4.)) * 265.; return vec2(mix(smoothstep(-.80, .30, cos(6.2832 * k)), .68, clamp(330. / fxW * 1.9 - .35, 0., 1.)), cos(a)); }
  // Short strokes, .0035 wide and .008 long, that flow over the card like hair; each lights up on its own, few of them brightly. l: how much light there is, 0 to 1. Special Illustration Rares and Tera Pokémon (photos of Mega Absol ex 180, Sylveon ex, Eevee ex 75, Vespiquen ex 212)
  float fxStrokes(vec2 u, vec2 H, float l){
    float fine = min(300., fxW * .42), k = (u.y * .83 + u.x * .40 + .10 * fxNoise(u * 4.3 + fxa.w * 9.) + .030 * fxNoise(u * 15.)) * fine, i = floor(k), t = (u.x * .83 - u.y * .40) * fine * .38 + fxH(vec2(i, 1.7)) * 9., j = floor(t), r = fxSand(vec2(j, i)), b = fxH(vec2(i * .37, r * 41.)), e = (fract(t) - .5) / (.34 + .22 * b), f = (fract(k) - .5) / (.36 + .14 * r), g = fxLit(b * 3. + r + dot(H, vec2(r, b) * 3. - 1.5), .95);
    return max(0., 1. - e * e) * max(0., 1. - f * f) * (.16 + .84 * smoothstep(.05, .95, g)) * (.35 + .65 * l) * (.50 + .8 * r);
  }
  // Glitter woven like cloth: small soft grains, some longer to the side and some longer downward, about 330 to a card's width, so it's a fine shimmer and never a pattern of squares. Where a grain is smaller than the screen can show, only their average. x: the level ones, y: the upright ones. Mega Evolution Pokémon ex (photos of Mega Absol ex 86 and 161)
  vec2 fxCloth(vec2 u, vec2 H, vec2 l){
    vec2 g = mat2(.985, .174, -.174, .985) * u * 460. + 1.3 * sin(u.yx * 61.), n = vec2(fxNoise(g * vec2(.66, 1.)), fxNoise(g.yx * vec2(.66, 1.) + 37.3));
    return l * mix(vec2(.42), .14 + .62 * smoothstep(.12, .98, n), clamp(fxW / 460. * .60 - .55, 0., 1.));
  }
  // Narrow bands of light that rise to the right at odd distances, clear between them; each goes through a few colors, and which ones shifts across the card. Illustration Rares and Shiny Rares (photos of Budew 221, Pikachu 131 and promo 88)
  float fxHue(vec2 H){ return .36 + 1.2 * H.x; }
  vec3 fxStreaks(vec2 u, vec2 H){
    float s = fxNoise(mat2(.94, .34, -.34, .94) * u * 430.), far = clamp(430. / fxW * 1.9 - .5, 0., 1.), x = dot(H, vec2(.755, .656)) + .012 * (mix(s, .5, far) - .5), grain = mix(.72 + .56 * s, 1., far); vec3 o = vec3(0.);
    for (int j = 0; j < 2; j++) { float k = float(j), g = x * (k < .5 ? 4.3 : 7.9) + 40.2 + k * 7.3, i = floor(g), r = fxH(vec2(i, 3.1 + k)), q = fxH(vec2(i, 7.7 + k)), w = mix(.07, .20, r * r), c = (fract(g) - .26 - .48 * q) / w, l = max(0., 1. - c * c);
      o = max(o, mix(fxSpec(fxHue(H) + (r - .5) * .26 - (.05 + .13 * q) * c), vec3(1.), .05 + .15 * exp(-c * c * 7.)) * l * (k < .5 ? .55 + .50 * q : .90 * smoothstep(.40, .80, q))); }
    return o * grain;
  }
  // 1 on the border of a card.
  float fxEdge(vec2 u){ return step(min(min(u.x, 1. - u.x), min(u.y, 1.3968 - u.y)), .038); }
  // The silver bar with number, height and weight under a Pokémon's picture and the tag at the top left are printed flat. fxa.z: 2 when there is one.
  float fxBar(vec2 u){ return fxa.z < 1.5 ? 0. : max(fxDown(.0225, .0205, abs(u.y - .6815)) * fxDown(.964, .960, u.x + max(0., u.y - .672) * 1.1) * fxDown(-.044, -.047, -u.x - max(0., u.y - .690) * .8), fxDown(.196, .190, u.x + (u.y - .042) * .8) * fxDown(.0245, .0225, abs(u.y - .064))); }
  // A box with round ends that lean to the left at the foot, as the rule on a Trainer has it. m: its middle's height, half its height, where its ends begin; r: how far they reach.
  float fxLozenge(vec2 u, vec4 m, vec2 r){ float s = .8 / fxW, y = u.y - m.x, w = sqrt(max(0., 1. - y * y / (m.y * m.y))), x = u.x + .21 * y; return fxDown(s, -s, abs(y) - m.y) * smoothstep(-s, s, x - m.z + r.x * w) * smoothstep(-s, s, m.w + r.y * w - x); }
  // What is foil on a reverse holo Trainer since 2023, whatever its pattern: the letters of the bar at the top, the strips beside the picture, and all below it but for the silver rim of the rule. Of special Energy only those letters and the field with the text. The name's bar is flat, and so is the frame of the picture (photos of AZ's Tranquility 76, Misty's Vitality 80 and Voltaic Lightning Energy 84).
  float fxPlate(vec3 c, vec2 u){
    if (plate < .5) return 1.;
    float s = .8 / fxW, top = fxDown(.62, .46, min(c.r, min(c.g, c.b))) * step(max(abs(u.x - .5) - .45, abs(u.y - .066) - .028), 0.);
    if (plate > 1.5) return max(top, fxDown(s, -s, abs(u.y - 1.0995) - .1965));
    vec2 b = abs(u - vec2(.4986, .3642)) - vec2(.427, .3643);
    return max(top, step(.191, u.y) * (1. - fxDown(s, -s, max(b.x, b.y))) * (1. - fxLozenge(u, vec4(1.2817, .0664, .3894, .8993), vec2(.0711, .0785)) * (1. - fxLozenge(u, vec4(1.2806, .0619, .3894, .8993), vec2(.0508, .0600)))));
  }
  // White letters are opaque ink: they stay white also where nothing shines.
  vec3 fxLetters(vec3 c, vec3 lit, vec2 u){ return mix(lit, max(lit, c), smoothstep(.90, .98, min(c.r, min(c.g, c.b))) * max(smoothstep(.70, .74, u.y), fxDown(.15, .12, u.y))); }
  // Opaque ink on a dull or dark ground: white letters, the energy symbols.
  float fxInk(vec3 c){ float lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)); return max(smoothstep(.55, .78, lo), smoothstep(.40, .55, hi - lo)); }
  // The same streaks paler, with a white middle, as they are on mirror foil in the hand.
  vec3 fxSoft(float x, float w){ vec3 b = fxBeams(x, w); return mix(b, vec3(max(b.r, max(b.g, b.b))), .30); }
  // Dots of one size of grid: each has its own angle, so each lights up at its own moment.
  vec3 fxDots(vec2 u, vec2 H, float pitch, float seed, float share, float small, float big, float soft){
    vec2 g = u / pitch, id = floor(g); float a = fxH(id + seed), b = fxH(id + seed + 3.7), c = fxH(id + seed + 7.1), R = mix(small, big, b * b), px = 1. / (pitch * fxW);
    float d = length(fract(g) - .5 - (vec2(c, fract(c * 7.3 + a)) - .5) * (1. - 2. * R)), m = step(a, share) * fxDown(R + px + soft * R, max(0., R - px - soft * R), d);
    return m * (.22 + .78 * fxLit(b * 5. + dot(H, vec2(c, a) * 2.6 - 1.3), .75)) * mix(vec3(1.), fxSpec(c * .35 + dot(H, vec2(.62, .5))), .72);
  }
  // Water web (2017 to 2019): where the light is, ragged bands through all colors, in loops that rise steeply to the right.
  vec3 fxPool(vec2 u, vec2 H){
    float a = u.x * .88 + u.y * .47, b = u.x * .47 - u.y * .88, n = fxNoise(vec2(a * 3.9, b * 1.45) + 3.) + .42 * fxNoise(vec2(a * 9.5, b * 3.9) + 9.), rag = fxNoise(vec2(a * 52., b * 9.) + 5.) - .5, t = fract(n * 1.75 + a * .55 + dot(H, vec2(.88, .47)) * 1.15 + .11 * rag + .12), s = (t - .16) / .46, d = s * 2. - 1.;
    float l = max(0., 1. - d * d), zone = .22 + .78 * fxLit(dot(H, vec2(.55, .30)) * .9 + .35 * fxNoise(u * 2.3 + 17.) - .08, .95);
    l = 1. - d * d * d * d; l *= step(abs(d), 1.); return fxSpec(.03 + s * .76) * l * zone * (.80 + .60 * rag) + .20 * vec3(max(0., 1. - d * d * 3.)) * zone * zone;
  }
  // Grooves of full art cards, 150 to a card's width (.0055 to .008 apart on scans of eleven cards of 2014 to 2019). x: the groove (0 to 1), y: which way it leans there. They run in bows; kind 1: some in zigzags, as on rainbow rares. On the frame they slant. kind -1: with small waves, as on the ground of Professor Juniper 116 and Gyarados 114.
  vec2 fxCarve(vec2 u, float kind){
    float n = fxNoise(u * 2.3 + fxa.w * 9.), n2 = fxNoise(u * 5.1 + 7.), rim = step(min(min(u.x, 1. - u.x), min(u.y, 1.397 - u.y)), .038), far = clamp(150. / fxW * 2.6 - .35, 0., 1.), z = max(kind, 0.) * step(.60, n) * .006 * abs(fract(u.x * 30. + n * 3.) * 2. - 1.);
    float k = rim > .5 ? (u.x * .64 + u.y * .77) * 150. : (u.x * .38 + u.y * .92 + .36 * n + .09 * n2 + z) * 150. + min(kind, 0.) * .26 * sin(u.x * 150. + n * 6.);
    return vec2(mix(.5 + .5 * cos(6.2832 * k), .5, far), rim > .5 ? .4 : n * 1.6 + n2 * .5 + z * 40.);
  }
  // Soft fields of light beside each other, the whole rainbow within a bit more than half a card (scans of Articuno 132 and Professor Juniper 116), none of them white. way: across them.
  vec3 fxFields(vec2 u, vec2 H, vec2 way){ float s = dot(H, way), n = fxNoise(u * vec2(1.7, 1.1) + fxa.w * 9. + 3.); return fxSpec(s * (fxa.y > 3.5 ? 1.15 : 1.65) + .26 * n + fxa.w) * (.34 + .66 * fxLit(s * .85 + .30 * n + .10, 1.)); }
  // Splinters between straight lines of three directions, .055 to .15 card widths across: which one this is, and how far its nearest edge is, in card widths.
  vec3 fxSplinter(vec2 v, out float edge){
    vec3 a = vec3(dot(v, vec2(.93, .37)) * 18.9, dot(v, vec2(-.28, .96)) * 16.7, dot(v, vec2(.76, -.65)) * 13.9) + vec3(.3, .7, .1), i = floor(a), q = floor(a + .5), d = abs(a - q);
    i -= 1. - step(.40, vec3(fxH(vec2(i.x, 1.7)), fxH(vec2(i.y, 4.1)), fxH(vec2(i.z, 8.3)))); // four in ten lines are left out, so the pieces differ in size
    d += step(vec3(fxH(vec2(q.x, 1.7)), fxH(vec2(q.y, 4.1)), fxH(vec2(q.z, 8.3))), vec3(.40)); d /= vec3(18.9, 16.7, 13.9); edge = min(d.x, min(d.y, d.z)); return i;
  }
  // Narrow beams, each in a color of its own.
  vec3 fxRays(float x, float w){ vec3 b = fxBeams(x, w); return max(b.r, max(b.g, b.b)) * mix(vec3(1.), fxSpec(fxH(vec2(floor(x), 5.3)) + fxa.w * 3. + (fract(x) - .5) * .9), .72); }
  // The fields of a Pokémon-EX that are printed flat: the text, but not the gold rule in its corner (fxa.z 3: nor the one across it on Mega Evolutions), and the name.
  float fxPanel(vec2 u){
    vec2 a = abs(u - vec2(.5, 1.035)) - vec2(.437, .285), r = abs(u - vec2(.712 - (u.y - 1.235) * .45, 1.235)) - vec2(.205, .062), n = abs(u - vec2(.60, .110)) - vec2(.325, .040);
    return max((1. - smoothstep(-.018, .018, max(a.x, a.y))) * smoothstep(-.006, .006, max(r.x, r.y)) * (fxa.z < 2.5 ? 1. : smoothstep(-.006, .006, max(abs(u.x - .46) - .395, abs(u.y - .887) - .060))), 1. - smoothstep(-.008, .008, max(n.x, n.y)));
  }
  vec3 fxWeave(vec2 u, vec2 H, float s){ vec2 g = u * vec2(30., 88.) + vec2(fxH(vec2(floor(u.y * 88.), s)) * 5., 0.), id = floor(g), f = fract(g); float a = fxH(id + s), b = fxH(id + s + 4.), soft = clamp(88. / fxW * 2. - .35, 0., 1.); return mix(vec3(1.), fxSpec(b * .4 + dot(H, vec2(.6, .5))), .55) * step(.5, a) * fxLit(b * 5. + dot(H, vec2(1.1, 1.7)), .6) * fxDown(1., .45, abs(f.x * 2. - 1.)) * mix(fxDown(.95, .35, abs(f.y * 2. - 1.)), .55, soft); }
  // Upright lines, 118 to a card, dark between them (photos of Cresselia and Beedrill from Chilling Reign): a few neighbors light up together, a few stay dim, and each goes through all colors, blue on top, red below.
  vec3 fxUpright(vec2 u, vec2 H){
    float x = u.x * 118., i = floor(x), f = fract(x), a = fxH(vec2(i, 1.7)), v = i / 118., k = clamp(118. / fxW * 1.8 - .5, 0., 1.);
    float few = smoothstep(.40, .56, fxNoise(vec2(v * 32., H.x * 1.5 + 7.)) + (a - .5) * .30), t = fract(H.y * 1.25 - H.x * 2.2 + (fxNoise(vec2(v * 9., 4.)) - .5) * 1.0 + (a - .5) * .07 + .35), s = t / .80, seen = smoothstep(0., .12, s) * fxDown(1., .86, s), wide = .45 + .55 * exp(-H.x * H.x * 3.2);
    float bar = mix(smoothstep(0., .14, f) * fxDown(.84, .66, f) * (.74 + .52 * fxH(vec2(i, floor(u.y * 210.)))), .64, k);
    return fxSpec(s * .74) * seen * mix(.05, 1., few) * wide * bar * 1.5 + .05 * bar;
  }
  // Foil as rough as sandpaper: grains without order, n to a card's width, each with a bright side and a dark one. x: which side, -1 to 1; y: which way a grain faces, 0 to 1. Glitter of Sword & Shield (photos of Pikachu VMAX 188, Charizard V 79, Arceus VSTAR GG70, Celebi 9)
  vec2 fxRough(vec2 u, float n){ vec2 p = fxTurn(.5) * u * n; float a = fxNoise(p), k = 1. - clamp(n / fxW * 1.9 - .5, 0., 1.); return vec2((a - fxNoise(p + vec2(.60, .52))) * 1.6 * k, mix(.5, fxNoise(p * .71 + 31.7), k)); }
  // Bands of light that rise to the right, broad and narrow ones at odd distances, blue in the middle and with warm edges, sandy: their edges fray into fine grain (photos of Celebi V and Pikachu V). On Pokémon-V and everything textured from 2020 to 2023.
  vec3 fxRise(vec2 u, vec2 H){
    float b = mix(fxNoise(u * vec2(210., 250.)), .5, clamp(230. / fxW * 2.2 - .4, 0., 1.)), x = dot(H, vec2(.755, .656)) + .012 * (b - .5), y = dot(H, vec2(.656, -.755));
    vec3 o = vec3(0.);
    for (int j = 0; j < 2; j++) {
      float k = float(j), g = x * (k < .5 ? 3.6 : 8.3) + 40.35 + k * 7.3, i = floor(g), r = fxH(vec2(i, 3.1 + k)), q = fxH(vec2(i, 7.7 + k)), w = mix(.09, .20, r), c = (fract(g) - .30 - .40 * q) / w, l = exp(-c * c);
      o += mix(vec3(1.), fxSpec(.55 + .22 * c + (r - .5) * .55 + y * .45), .76 + .20 * min(1., abs(c))) * l * (k < .5 ? .45 + .55 * q : .85 * smoothstep(.35, .8, q));
    }
    o *= .35 + .65 * exp(-x * x * 2.2);
    return o * (.72 + .52 * b);
  }
  // Ridges like those of a fingerprint, n to a card's width, that fall gently to the right over the whole card, straight or in waves: 0 between them, 1 on top.
  float fxRidges(vec2 u, float n, float wave){
    float k = (u.y * .90 - u.x * .30 + wave * fxNoise(u * 2.9 + fxa.w * 9.) + .16 * wave * fxNoise(u * 9. + 4.)) * n; return mix(smoothstep(-.75, .75, cos(6.2832 * k)), .5, clamp(n / fxW * 2.6 - .3, 0., 1.));
  }
  // Short scratches lying across the card, bright silver with a little color. A broad part of them lights up at a time.
  vec3 fxTinsel(vec2 u, vec2 H){
    float y = u.y * 112., j = floor(y), a = fxH(vec2(j, 1.7)), x = u.x * mix(2.5, 9., a) + fxH(vec2(j, 9.3)) * 7., e = fract(x), s = fxH(vec2(floor(x) + 3., j)), far = clamp(112. / fxW * 1.6 - .25, 0., 1.);
    float zone = fxLit(u.x * .85 + .28 * fxNoise(u * 3. + 5.) + H.x * .85 + H.y * .35 + .2, 1.), l = smoothstep(0., .12, e) * fxDown(1., .55, e) * step(.22, s) * (.25 + .75 * step(.8, s) + .75 * fxLit(s * 5. + H.y * 1.7 + H.x * .3, .95)) * mix(.35 + .65 * sin(fract(y) * 3.1416), .8, far);
    return mix(vec3(1.), fxSpec(s * .45 + u.x * .8 + H.x * .9 + H.y * .4), .42) * mix(l, .34, far * .7) * (.16 + .84 * zone) + .04;
  }
  // Upright stripes, each through all colors from top to bottom.
  vec3 fxColumns(vec2 u, vec2 H, float thin){ float x = H.x + .012 * sin(u.y * 5.), y = x - .41, z = x + .46; return (max(0., 1. - x * x * thin) + .55 * max(0., 1. - y * y * thin * 2.3) + .45 * max(0., 1. - z * z * thin * 1.7)) * fxSpec(u.y * .62 + H.y * .5 + x * 1.7); }
  // The fine wavy grooves of textured cards. Where they lean the right way, a patch of them lights up. xyz: the light, w: the groove itself.
  vec4 fxGrain(vec2 u, vec2 H){
    float n = fxNoise(u * 2.7 + fxa.w * 9.), w = sin(u.x * 71. - u.y * 30. + n * 6.), k = (u.x * .42 + u.y + .16 * n + .0055 * w) * 128., line = mix(.5 + .5 * cos(6.2832 * k), .5, clamp(128. / fxW * 1.9 - .3, 0., 1.));
    float t = n * 1.5 + .16 * w; return vec4(fxSpec(t * .5 + dot(H, vec2(.75, .6)) + .15) * fxLit(t * .9 + dot(H, vec2(.62, .48)), .5) * (.30 + .70 * line) * .62 + .07 * line, line);
  }
  // The golden border of the 30th Celebration's reprints; on the e-Reader card it reaches far in on the left and at the bottom.
  float fxRim(vec2 u){ return fxa.x > .5 ? max(max(step(u.x, .122), step(.953, u.x)), max(step(u.y, .0475), step(1.264, u.y))) : step(min(min(u.x, 1. - u.x), min(u.y, 1.3968 - u.y)), .040); }
${Object.entries(ART).map(([key, { draw, grit = 0, tint = .5, words = 0, over = '0.', last = '', rest = .85, loose }], i) => `  #${i ? 'el' : ''}if FX == ${i + 1} // ${key}
  #define GRIT ${typeof grit === 'number' ? grit.toFixed(2) : `(${grit})`}
  #define TINT ${typeof tint === 'number' ? tint.toFixed(2) : `(${tint})`}
  const float WORDS = ${words.toFixed(1)};
  float fxOver(){ return ${over}; }
  float fxRest(){ return ${typeof rest === 'number' ? rest.toFixed(2) : rest}; }
  vec4 fxFoil(vec2 u, vec2 H){ vec3 F = vec3(0.); float tone = 1.;${loose ? ' u += vec2(fract(fxa.w * 7.3), fract(fxa.w * 31.7)) * 1.6;' : ''}${draw}return vec4(F, tone); }
  void fxLast(vec3 c, vec2 u, vec3 F, inout vec3 lit, inout float m){${last}}
`).join('')}  #else // no foil
  #define GRIT 0.
  #define TINT .5
  const float WORDS = 0.; float fxOver(){ return 0.; } float fxRest(){ return 1.; } vec4 fxFoil(vec2 u, vec2 H){ return vec4(0., 0., 0., 1.); } void fxLast(vec3 c, vec2 u, vec3 F, inout vec3 lit, inout float m){}
  #endif
  vec3 fxDodge(vec3 c, vec3 f){ return min(vec3(1.), c / max(vec3(.07), 1. - f)); }

  // The card's color c at pixel p with its foil on it. at: where the light stands, in the card's pixels. m: how much of p is foil.
  vec3 foiled(vec3 c, vec2 p, vec2 size, vec2 at, float m){
    #if FX == 0
    return c;
    #endif
    fxW = size.x * fxK; vec2 u = p / size.x, h = (at - p) / size.x, lp = clamp(at, vec2(0.), size), n = (lp - p) / size.x, H = h * inversesqrt(1. + .22 * dot(h, h)); float close = .38 + .62 * exp(-length((at - lp) / size) * 1.1), pool = close * (.34 + .66 * exp(-dot(n, n) * 1.7));
    m = max(m, fxOver());
    fxTop = vec3(0.); vec4 f = fxFoil(u, H);
    vec3 F = min(f.rgb * pool * 1.18, vec3(.95));
    // A little glitter over the flat ones.
    if (GRIT > 0.) {
      vec2 g = p / max(4.4, size.x * .011), id = floor(g); float a = fxH(id), b = fxH(id + 3.1);
      F = min(F + GRIT * pool * fxDown(.12 + .16 * b, .04, length(fract(g) - .5 - (vec2(b, fxH(id + 7.7)) - .5) * .5)) * fxLit(a * 7. + dot(H, vec2(b, a) * 4. - 2.), .34) * mix(vec3(1.), fxSpec(a), .5), vec3(.96));
    }
    // On white paper light can only take away, so there the color shows as a tint.
    float white = min(c.r, min(c.g, c.b)), top = max(F.r, max(F.g, F.b)), L = dot(c, vec3(.3, .59, .11));
    // Black ink hides the foil, so letters stay dark; in the picture some light gets through.
    float words = WORDS > .5 ? 1. : max(smoothstep(.62, .72, u.y), fxDown(.16, .11, u.y)), ink = max(c.r, max(c.g, c.b));
    #ifdef GEM
    vec2 in1 = step(gem.xy, p / size) * step(p / size, gem.zw); words *= 1. - in1.x * in1.y * step(gem2.z, 1.5); // the letters there are light, the ground is foil under black
    #endif
    #ifdef HALF
    words *= 1. - .85 * fxHalf * step(.11, u.y); // not on the HP
    #endif
    F *= mix(.55 + .45 * smoothstep(.16, .50, ink), .12 + .72 * smoothstep(.32, .80, ink), words); top = max(F.r, max(F.g, F.b));
    // Between the lights a holo is as bright as the print, on average over the card: tone only says where it's brighter and where it's darker than that.
    vec3 base = c * mix(1., .93, L) * (.97 + .8 * (f.a - fxRest())), lit = fxDodge(base, F * (1. - .42 * L)) * (1. - (top - F) * white * TINT);
    // The printing over foil is thin: also where it's dark, some light comes back. Most where only the Pokémon is foil: scans show it black, but in the hand it lights up.
    lit += F * (masked > 1.995 ? .42 : .17 * (1. - words)) * (1. - lit) * (1. - .6 * L);
    fxLast(c, u, F, lit, m); m *= fxPlate(c, u);
    #ifdef LOUD // small pictures that have to show where the foil is ("Which one is yours?"): x how much more of it, y silver on dark cards, below 0 gray on white ones
    lit -= c; c += m * (max(lit, 0.) * loud.x + min(lit, 0.)); c = clamp(c + m * loud.y * (loud.y > 0. ? fxSilver * (1. - c) : c), 0., 1.);
    #else
    c = mix(c, lit, m);
    #endif
    { vec3 T = min(fxTop * pool, vec3(.95)); float t = max(T.r, max(T.g, T.b)); c = (1. - (1. - c) * (1. - T)) * (1. - (t - T) * white * .45); }
    #ifdef FXMORE
    float gold = fxLit(h.x * .35 + h.y * .3 + u.x * .9, 1.);
    if (mark.z > .001) { if (mark.w < 0.) { // printed thinly over the foil, a sixth darker than the paper: smooth, or with wavy upright ribs (photos of Pikachu 115 and Emboar 100)
        vec2 q = (u - mark.xy) / mark.z * vec2(1., .948) / 24.; float ribbed = step(mark.w, -1.5), s = smoothstep(.12, .62, texture2D(signs, vec2(.5 + q.x, .4708 - q.y)).r) * step(max(abs(q.x), abs(q.y)), .5) * (1. - .85 * smoothstep(.72, .88, min(c.r, min(c.g, c.b)))), far = clamp(105. / fxW * 2.6 - .35, 0., 1.), rib = ribbed > .5 ? mix(.5 + .5 * cos(6.2832 * (u.x + .0045 * abs(fract(u.y / .024) * 2. - 1.)) / .0095), .5, far) : .5, near = exp(-dot(h, h) * 12.); c = mix(c, fxDodge(c * (.77 + (.02 + .06 * near) * (rib - .5)), F * (ribbed > .5 ? .20 + .22 * near * rib : .55) + .36 * near * pow(rib, 5.) * ribbed * vec3(1., .74, .45)), s * .94); }
      else { float s = fxSign((u - mark.xy) / mark.z, mark.w, mark.z * fxW); c = mix(c, fxDodge(c * .46, F * .9 + vec3(.04 + .30 * gold) * mix(vec3(1.), fxSpec(H.y + H.x), .4) * close), s * .88); } } // bare foil under the text: darker than the paper, with the pattern in it (photos of Primeape, Pidgeot and Medicham)
    if (gild > .5 && u.y > .036 && u.y < .108 && u.x > .045 && u.x < .875) { float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(.93, .80, .28) * (.62 + .62 * gold * close) + .12 * gold, gild > 1.5 && (gild < 2.5 || u.x > .64) ? smoothstep(.70, .84, l) : fxDown(.52, .30, l)); }
    if (stampBox.z > .001) { vec2 q = (p / size - stampBox.xy) / (stampBox.zw - stampBox.xy); vec4 s = texture2D(stamp, vec2(q.x, 1. - q.y)); s.a *= step(abs(q.x - .5), .5) * step(abs(q.y - .5), .5); float l = dot(s.rgb, vec3(.3, .59, .11)), b2 = fxLit(l * .6 + h.x * .5 + h.y * .4, 1.);
      vec3 ink = mix(vec3(smoothstep(.12, .70, l) * .50), s.rgb * (stampColor > 1.5 ? .86 : .62), min(stampColor, 1.)); c = mix(c, fxDodge(ink, (F * (stampColor < .5 ? .70 : .62) + .22 * b2 * close) * (stampColor > 1.5 ? .22 : 1.)), s.a); }
    #endif
    return c;
  }`;

// Which part of a card is foil: 1 the picture, 2 picture and border, 3 all but the picture, 4 everything inside the edge (see ../foil.js).
// corner: the evolution badge cut out of the picture (z: 1 top left, 2 bottom left), or how far its left corners are rounded (z: 3).
export const AREA = `
  // Ink on top of the foil: a stamp that was drawn onto the scan (stamps.js marks it in the picture's fourth channel). What's under it stays as it is.
  vec3 inked(vec4 t, vec3 lit){ return mix(lit, t.rgb, .92 * (1. - smoothstep(.984, .998, t.a)) * step(.9, t.a)); }
  #ifdef BADGE
  uniform vec3 disc; // the round badge with the stage before: its middle and radius
  #endif
  #ifdef THIRTY
  uniform vec2 thirty; // the middle of the stamp: a head and two ears
  float stamped(vec2 u){ vec2 q = u - thirty, e = vec2(abs(q.x), q.y) - vec2(.050, -.040), d = vec2(.066, -.078); return max(fxDown(1.04, .97, length(q / vec2(.080, .062))), fxDown(.027, .021, length(e - d * clamp(dot(e, d) / dot(d, d), 0., 1.)))); }
  #endif
  uniform float kind, strip; uniform vec4 area, edge, corner, maskAt; uniform sampler2D mask;
  float within(vec2 p, vec4 b, float s){ vec2 a = smoothstep(b.xy - s, b.xy + s, p), c = 1. - smoothstep(b.zw - s, b.zw + s, p); return a.x * a.y * c.x * c.y; }
  #if FX == ${NUMBER.get('glitter')}
  const bool RIM = true;
  #else
  const bool RIM = false;
  #endif
  #ifdef HALF // in the text from the middle on, more and more; up in the name's bar only around the HP. Not on the silver bar under the picture
  float halfway(vec2 p, vec4 b){ float low = smoothstep(b.w + .030, b.w + .040, p.y), side = step(b.z, p.x) * step(b.y, p.y); return max(max(low, side) * smoothstep(.50, .84, p.x + .05 * sin(p.y * 23.)), (1. - smoothstep(b.y - .012, b.y, p.y)) * smoothstep(.74, .80, p.x + p.y) * smoothstep(.037, .041, length(p * vec2(1., 1.3968) - vec2(.913, .085)))); }
  #endif
  float foilAt(vec2 p){
    float s = .004, pic = within(p, area, s), inner = within(p, edge, s), plain = pic; // plain: on reverse holos the badge isn't foil either
    #ifdef BADGE
    float knob = 1. - smoothstep(disc.z - .003, disc.z + .003, length((p - disc.xy) * vec2(1., 1.3968)));
    if (kind > 2.5) plain = max(plain, knob); else pic *= (1. - knob) * (1. - step(p.x, .635) * step(p.y, strip));
    #else
    if (kind > 2.5 && corner.z > .5 && corner.z < 2.5) { vec2 b = corner.z < 1.5 ? vec2(corner.w > 0. ? corner.w : area.y, corner.y) : vec2(corner.y, area.w + .035); plain = max(plain, within(p, vec4(edge.x, b.x, corner.x, b.y), s)); }
    if (corner.z > 2.5) { vec2 q = vec2(area.x + corner.x - p.x, max(area.y + corner.y - p.y, p.y - area.w + corner.y)) / corner.xy; if (q.x > 0. && q.y > 0.) pic *= fxDown(1.03, .97, length(q)); }
    else if (corner.z > 1.5) pic *= 1. - step(p.x, corner.x) * step(corner.y, p.y);
    else if (corner.z > .5) pic *= (1. - step(p.x, corner.x) * step(p.y, corner.y)) * (1. - step(p.x, .635) * step(p.y, strip));
    #endif
    float m = kind < .5 ? 0. : kind < 1.5 ? pic : kind < 2.5 ? max(pic, edge.z > .999 ? 0. : 1. - inner) : kind < 3.5 ? inner * (1. - plain) : edge.z > .999 ? 1. : inner;
    #ifdef HALF
    fxHalf = halfway(p, area); m = max(m, inner * fxHalf);
    #endif
    #ifdef GEM // Prism Star: the rule under the picture is foil too, and a diamond behind the text, but not the star in it, nor the bar with weakness and retreat
    vec2 g = abs(p - gem2.xy) / gem2.zw, t = g * vec2(1.96, 1.52); float star = min(min(t.x + t.y * 3.1, t.y + t.x * 3.1), 1.45 * (max(t.x, t.y) + 2.3 * abs(t.x - t.y)));
    float lean = gem2.z > 2.5 ? gem2.w : 0.; if (lean > 0.) m *= 1. - smoothstep(area.w - .07, area.w, p.y); // Ancient Traits: the picture fades out behind the attacks
    m = max(m, within(p, gem, s) * (lean > 0. ? smoothstep(-s, s, p.x - gem.x - lean * (gem.w - p.y) / (gem.w - gem.y)) : 1.)); m = max(m, fxDown(1.01, .98, g.x + g.y) * smoothstep(.98, 1.04, star) * (1. - within(p, vec4(0., gem2.y + gem2.w * .53, 1., gem2.y + gem2.w * .68), s)));
    #endif
    // The subject, from the card's outline (see maskOf). masked: 0 none, 1 it isn't foil, up to 1.5 when some of the pattern shows through the white under it, 2 only it is foil.
    if (masked > .5) { vec2 q = (p - maskAt.xy) / (maskAt.zw - maskAt.xy); float low = maskAt.x < .001 && (maskAt.w > .56 || (maskAt.w > .49 && maskAt.w < .50)) && maskAt.w < .9 ? 1.25 : 1.; if (min(q.x, q.y) > 0. && q.x < 1. && q.y < low) { float k = smoothstep(.28, .72, texture2D(mask, vec2(q.x, min(q.y, .99))).r) * (low > 1. ? 1. - smoothstep(.95, 1.25, q.y) : 1.); m *= masked < 1.995 ? 1. - k * (2. - masked) : k; } }
    #ifdef THIRTY
    #if FX == ${NUMBER.get('glitter')}
    if (fxa.y > .5) m *= mix(fxa.y > 2.5 ? .45 : mix(1., .42, smoothstep(.555, .60, p.y)), 1., fxRim(vec2(p.x, p.y * 1.3968))); // full art: quieter behind the text
    #endif
    #endif
    #ifdef THIRTY
    m *= 1. - stamped(vec2(p.x, p.y * 1.3968));
    if (fxa.x > .5 && RIM && p.x < .122) { vec2 b = abs(vec2(p.x, p.y * 1.3968) - vec2(.51, .43)) - vec2(.46, .265) + .19; m *= 1. - fxDown(.003, -.003, length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .19) * step(area.x, .2) * (1. - pic); } // the flat yellow frame around the e-Reader card's picture
    #endif
    return m;
  }`;
// The gloss every card has: brighter around the light, a little deeper away from it.
export const GLOSS = `
  vec3 gloss(vec3 c, vec2 p, vec2 size, vec2 at){
    vec2 lp = clamp(at, vec2(0.), size); float close = .30 + .70 * exp(-length((at - lp) / size) * 1.15), q = length(p - lp) / length(max(lp, size - lp));
    float bright = (q < .34 ? mix(.95, .16, q / .34) : mix(.16, 0., (q - .34) / .66)) * close * .62, deep = clamp((q - .34) / .66, 0., 1.) * .26 * close;
    c = mix(c, sqrt(c), bright); return mix(c, c * c, deep);
  }`;
// A card's values for the uniforms, as numbers and lists. defines: for a program with only this card's pattern in it, FXMORE when it's also stamped or has gold letters.
export function foilUniforms(c) {
  const a = c.area, b = a.badge, f = foilFx(c), none = [0, 0, 0, 0], thirty = f.n ? stampOf(c) : null;
  return { kind: { none: 0, window: 1, frame: 2, reverse: 3, full: 4 }[a.kind], area: a.box, edge: a.edge, corner: b ? [b.x, b.y, b.at === 'top' ? 1 : 2, b.top ?? 0] : a.round ? [...a.round, 3, 0] : none, strip: b?.strip ?? 0, ...(b?.disc && { disc: b.disc }), masked: 0, maskAt: a.at ?? [0, 0, 1, 1],
    fx: f.n, fxa: f.a, ...(f.lay && { lay: f.lay }), gild: f.gild, plate: f.plate, mark: f.mark ?? none, stampBox: f.stamp?.box ?? none, stampColor: f.stamp?.color ?? 0, stampUrl: f.stamp?.url ?? null, ...(a.gem && { gem: a.gem.slice(0, 4), gem2: a.gem.length > 4 ? a.gem.slice(4) : [-9, -9, 1, 1] }), ...(thirty && { thirty }), defines: { FX: f.n, ...((f.stamp || f.mark || f.gild) && { FXMORE: 1 }), ...(a.gem && { GEM: 1 }), ...(a.half && { HALF: 1 }), ...(b?.disc && { BADGE: 1 }), ...(thirty && { THIRTY: 1 }) } };
}

// ── one card on a canvas of its own ── For the opened card, over its picture. null without WebGL: then the foil made with CSS stays.
export function foilView() {
  const canvas = document.createElement('canvas'), o = { alpha: true, antialias: false, powerPreference: 'low-power' }, two = canvas.getContext('webgl2', o), gl = two ?? canvas.getContext('webgl', o);
  if (!gl) return null;
  const VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }', FRAGMENT = `precision highp float; varying vec2 vUv; uniform sampler2D map; uniform vec2 size, at;${FOILFX}${AREA}${GLOSS}
    void main(){ vec2 q = vec2(vUv.x, 1. - vUv.y), p = q * size, e = abs(p - size * .5) - size * .5 + size.x * .046; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - size.x * .046, a = clamp(.5 - d, 0., 1.);
      vec4 t = texture2D(map, vUv); vec3 c = gloss(inked(t, foiled(t.rgb, p, size, at, foilAt(q))), p, size, at); gl_FragColor = vec4(c * a, a); }`;
  const programs = new Map(), quick = gl.getExtension('KHR_parallel_shader_compile'), DONE = 0x91B1; let now = null; // one for each pattern that was asked for; COMPLETION_STATUS_KHR
  // Asking how a program came out waits for it, a tenth of a second or two: only when it's needed
  function begin(defines) {
    const head = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join('');
    if (!programs.has(head)) {
      const prog = gl.createProgram(), [, frag] = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]].map(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); return s; });
      gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); programs.set(head, { prog, frag, at: new Map() });
    }
    return programs.get(head);
  }
  function use(defines) {
    const p = begin(defines), { prog, frag } = p, asked = 'ok' in p; if (!asked) { p.ok = gl.getProgramParameter(prog, gl.LINK_STATUS); if (!p.ok && !gl.isContextLost()) console.warn('Foil:', gl.getShaderInfoLog(frag) || gl.getProgramInfoLog(prog)); }
    now = p.ok ? p : null; if (now) { gl.useProgram(prog); if (!asked) ['map', 'signs', 'stamp', 'mask'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(prog, k), i)); } return !!now;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const place = k => { if (!now.at.has(k)) now.at.set(k, gl.getUniformLocation(now.prog, k)); return now.at.get(k); }, put = (k, v) => Array.isArray(v) ? gl[`uniform${v.length}fv`](place(k), v) : gl.uniform1f(place(k), v);
  const texture = unit => { const t = gl.createTexture(); return image => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const mips = !!image && (!!two || !(image.width % 512 || image.height % 512)); if (mips) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', image?.repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE], ['WRAP_T', image?.repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); }; };
  const map = texture(0), signs = texture(1), stamp = texture(2), outline = gl.createTexture(); let sheet = null; stamp(null);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, outline); for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1));
  return {
    canvas,
    // Resolves when set() with this card won't hold up the page. Five seconds at most: then set() waits for the rest itself.
    async prepare(card) { const p = begin(foilUniforms(card).defines), end = performance.now() + 5000; if (quick) while (!('ok' in p) && !gl.isContextLost() && !gl.getProgramParameter(p.prog, DONE) && performance.now() < end) await new Promise(r => setTimeout(r, 16)); },
    // image and logo have to be loaded with crossOrigin; logo is the picture at foilUniforms(card).stampUrl, or nothing. mask is what maskOf(card) finds.
    set(card, image, logo, mask) { const { stampUrl, defines, ...u } = foilUniforms(card); if (!use(defines)) return false; const s = signSheet(card); if (s !== sheet) signs(sheet = s); map(image); stamp(logo ?? null); if (!logo) u.stampBox = [0, 0, 0, 0]; if (mask) { u.masked = maskedAs(card); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, outline); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, mask.w, mask.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, mask.data); } for (const k in u) put(k, u[k]); return true; },
    // w, h: the size on the page. x, y: where the light is, 0 to 1 over the card.
    draw(w, h, x, y, ratio = Math.min(devicePixelRatio || 1, 2)) { const W = Math.round(w * ratio), H = Math.round(h * ratio); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H); put('size', [W, H]); put('at', [x * W, y * H]); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

// Foil for a card that's drawn with elements: puts the canvas over the pictures in face, and draws again whenever --mx or --my on owner change.
// Two of them take turns, so a card that leaves keeps its foil while the next one comes. Without WebGL it returns false and CSS does it.
const views = []; let none = false;
export async function foilOn(face, card, owner, picture) {
  if (none || !card.img || card.area.kind === 'none') return false;
  if (views.some(x => x.face === face)) return true;
  let v = views.find(x => !x.face?.isConnected) ?? (views.length < 2 ? null : views[0]);
  if (!v) { v = foilView(); if (!v) { none = true; return false; } v.canvas.className = 'fxc'; v.canvas.setAttribute('aria-hidden', 'true'); v.canvas.addEventListener('webglcontextlost', () => { v.face?.classList.remove('fx'); v.canvas.remove(); views.splice(views.indexOf(v), 1); }); views.push(v); }
  v.face?.classList.remove('fx'); v.canvas.remove(); v.face = face; const mine = () => v.face === face && face.isConnected;
  const { stampUrl } = foilUniforms(card), later = maskOf(card), ready = v.prepare(card), logo = stampUrl ? await picture(stampUrl) : null, small = await picture(card.img); await ready; let mask = await Promise.race([later, new Promise(r => setTimeout(r, 200))]); if (!mine() || !small) return false;
  let last = '', now = small; const show = image => { last = ''; const ok = v.set(card, now = image, logo, mask); queueMicrotask(() => mine() && step()); return ok; }; if (!show(small)) return false;
  if (!mask) later.then(m => { if (m && mine()) { mask = m; show(now); } });
  if (card.big && card.big !== card.img) picture(card.big).then(i => i && mine() && show(i));
  // Called after every change of owner's style. The size is measured now and then only: it stays the same while the card moves.
  let w = 0, h = 0, measured = 0;
  const step = () => {
    if (!mine()) { watch.disconnect(); return; }
    if (!w || performance.now() - measured > 700) { w = face.clientWidth; h = face.clientHeight; measured = performance.now(); }
    const x = parseFloat(owner.style.getPropertyValue('--mx')), y = parseFloat(owner.style.getPropertyValue('--my')), at = [w, h, x, y].join();
    if (at !== last && w) { last = at; v.draw(w, h, Number.isFinite(x) ? x : .5, Number.isFinite(y) ? y : .4, Math.min((devicePixelRatio || 1) * 1.2, 2.4)); } // a little sharper: the card comes nearer than its own size
    if (!v.canvas.parentNode) { face.insertBefore(v.canvas, face.querySelector('.foil')); face.classList.add('fx'); }
  };
  const watch = new MutationObserver(step); watch.observe(owner, { attributes: true, attributeFilter: ['style'] });
  step(); return true;
}
