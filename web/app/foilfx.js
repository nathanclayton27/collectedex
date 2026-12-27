// What a card's foil looks like: its pattern, and the set's logo stamped on reverse holos from 2004 to 2007. Where the foil lies is in ../foil.js.
//
//   patternOf(card) → a key of PATTERNS
//   foilFx(card)    → { key, n, a: [sign, layout, 1, seed], stamp: { url, box, color } or null, mark: [x, y, size, sign] or null, gild }
//   FOILFX          the shader part: vec3 foiled(vec3 color, vec2 p, vec2 size, vec2 at, float m)
//   maskOf(card)    → a promise for the outline of what's in the picture, { w, h, data }, or null
//   signSheet()     a canvas with the energy symbols and balls, for the shader's `signs`
//   foilView()      the same foil on a canvas of its own, for one opened card
//
// Real foil doesn't move: the pattern stands still on the card, and the angle decides which parts light up, and in which color.

// Number in the shader → [key, name]. The order counts.
export const PATTERNS = [
  ['none', ''], ['starlight', 'Starlight'], ['cosmos', 'Cosmos'], ['firework', 'Fireworks'], ['rainbow', 'Plain rainbow foil'], ['energies', 'Energy symbols'], ['pinwheel', 'Pinwheels'], ['balls', 'Poké Balls and stars'],
  ['mirror', 'Mirror'], ['symbols', 'Type symbols'], ['chevron', 'Chevron tiles'], ['tiles', 'Pebble tiles'], ['tinsel', 'Tinsel'], ['line', 'Vertical lines'], ['sheen', 'Sheen'], ['mirage', 'Mirage'], ['web', 'Water web'],
  ['ice', 'Cracked ice'], ['crosshatch', 'Crosshatch'], ['confetti', 'Confetti'], ['parallel', 'Ball and symbol pattern'], ['etched', 'Etched'], ['gold', 'Etched gold'], ['prism', 'Rainbow rare'],
  ['stars', 'Beams and small stars'], ['squares', 'Square prisms'], ['chains', 'Poké Balls in chains'],
];
const NUMBER = new Map(PATTERNS.map(([key], i) => [key, i]));
export const patternName = key => PATTERNS[NUMBER.get(key)]?.[1] ?? '';

const isReverse = c => c.area?.kind === 'reverse' || /reverse/i.test(c.variant) || /-r$/.test(c.id) || !!c.tags?.includes('reverse-holo');
// What a version's label says about its foil.
const LABELS = [
  [/\b(Ball|Energy|Energy Symbol|Team Rocket|Rocket|Symbol) pattern\b/i, 'parallel'], [/cracked ice/i, 'ice'], [/cosmos|galaxy/i, 'cosmos'], [/water web|wave holo/i, 'web'], [/line holo/i, 'line'], [/mirage/i, 'mirage'],
  [/tinsel|poster collection/i, 'tinsel'], [/sheen/i, 'sheen'], [/mirror/i, 'mirror'], [/pixel|sequin|confetti|general mills|sparkle/i, 'confetti'], [/crosshatch/i, 'crosshatch'], [/starlight/i, 'starlight'],
];
// Reverse holos, by the first month a pattern was used. From 2004 to 2007 nearly every set had its own.
const REVERSE = [[202509, 'mirage'], [202409, 'tiles'], [202408, 'chains'], [202303, 'tiles'], [202002, 'chevron'], [201702, 'symbols'], [201612, 'symbols'], [201611, 'mirror'], [201108, 'symbols'], [200705, 'mirror'], [200604, 'rainbow'], [200602, 'cosmos'], [200510, 'rainbow'], [200505, 'balls'], [200502, 'pinwheel'], [200406, 'energies'], [200209, 'rainbow'], [200205, 'firework'], [0, 'cosmos']];
// The holo pattern of a time.
const HOLO = [[202303, 'mirage'], [202002, 'line'], [201612, 'web'], [201611, 'starlight'], [201402, 'sheen'], [201104, 'tinsel'], [200002, 'cosmos'], [0, 'starlight']];
const from = (list, d) => list.find(([m]) => d >= m)[1];
// Cards TCGdex lists with a foil that doesn't follow from their set and label, by number.
const among = list => { const s = new Set(); for (const x of list.split(' ')) { const [a, b = a] = x.split('-').map(Number); for (let i = a; i <= b; i++) s.add(i); } return s; };
const LISTED = {
  'Sword & Shield Promos': [among('10-13 26-29 31-34 39-42 46-48 51-54 58-60 70-75 79-82 92-95 116-120 126-129 172-175 177 189-192 209-212 220-222 231-234 244-247 273-279'), 'cosmos'],
  'Scarlet & Violet Promos': [among('9-12 23-26 40-43 46-48 61-64 93-96 99 119-122 137-140 149 155-158 167-172 185-188 199-202'), 'cosmos'],
  'Mega Evolution Promos': [among('5 6 18-21 68 69 78 79 86 87'), 'cosmos'], 'POP Series 8': [among('6-8 12 13 16'), 'ice'],
};

export function patternOf(c) {
  const { set = '', d = 0, rarity = '', variant = '', name = '', tags = [] } = c, tag = t => tags.includes(t), kind = c.area?.kind;
  if (kind === 'none') return 'none';
  const said = LABELS.find(([re]) => re.test(variant)); if (said) return said[1];
  const no = +(/\d+/.exec(c.no)?.[0] ?? 0), listed = LISTED[set]; if (listed?.[0].has(no)) return listed[1];
  // Basic Energy that leagues and shops gave away.
  if (set === 'League & Championship Cards' && d >= 200900 && d < 201200 && tag('basic-energy')) return 'crosshatch';
  if (set === 'Scarlet & Violet Energies') { if (/2023/.test(variant)) return 'cosmos'; if (/reverse/i.test(variant)) return no < 9 ? 'parallel' : 'tinsel'; }
  if (set === 'Trading Card Game Classic' && !/ ex\b/.test(name)) return 'confetti'; // finer than the others: glitter
  if (/^McDonald's|Celebrations: Classic Collection|Legendary Treasures: Radiant Collection/.test(set)) return 'confetti';
  if (/starless/i.test(variant)) return 'sheen';
  if (set === 'Call of Legends' && tag('basic-energy')) return 'mirror'; // only as reverse holos
  // Two times three legendaries of the EX series.
  if (/^(EX )?(Hidden Legends|FireRed & LeafGreen)$/.test(set) && /^(Regirock|Regice|Registeel|Articuno|Zapdos|Moltres) ex\b/.test(name)) return 'ice';
  if (isReverse(c)) {
    if (/^Best of (Promos|Game)$/i.test(set)) return 'cosmos';
    // Prizes from leagues and tournaments.
    if (d >= 200711 && d < 202303 && !/prerelease/i.test(variant) && /league|championship|champion|\bplace\b|winner|finalist|staff|\btop \d|professor|player reward/i.test(variant)) return 'crosshatch';
    if (tag('team-plasma') || /^Double Crisis$/.test(set)) return 'mirror';
    if (/^Rising Rivals$/.test(set) && /^RT\d/.test(c.no)) return 'ice';
    if (c.paradox) return 'mirror'; // Ancient and Future cards have rock layers and pixels printed there, and no symbols in the foil (PokeBeach on Paradox Rift)
    return from(REVERSE, d);
  }
  if (/\bBREAK\b/.test(name)) return 'squares';
  if (tag('gold') || /Hyper Rare|^Gold$/.test(rarity)) return 'gold';
  if (tag('rainbow') || /Rainbow/.test(rarity)) return 'prism';
  if (tag('radiant') || /Radiant/.test(rarity)) return 'crosshatch';
  if (tag('vmax') || tag('vstar') || c.tera) return 'etched'; // fine grooves, on the usual ones too
  // Shiny ones since Hidden Fates have silver foil with a fine texture, also behind the small pictures. So do the secret ones of Pokémon-EX and V.
  if (/: Shiny Vault$/.test(set) || (kind === 'full' && ((tag('shiny') && d >= 201908 && d < 202303) || (rarity === 'Secret Rare' && d >= 201202 && d < 202303 && /\b(EX|V)\b/.test(name))))) return 'etched';
  if (c.area?.subject === 'plain' && kind === 'full' && d >= 202303 && / ex\b/.test(name)) return 'stars';
  if (d >= 201104 && (tag('special-illustration-rare') || (tag('alt-art') && kind === 'full') || tag('amazing') || /Amazing|Black White|RGB|Futuristic|Mega Attack|Shiny Ultra|ACE SPEC/.test(rarity) || (tag('full-art') && !tag('illustration-rare') && d >= 201202) || (tag('shining') && d >= 201702))) return 'etched';
  if (/deck/i.test(variant) && d < 202303) return 'cosmos'; // cracked ice ones say so
  if (/^(Black Bolt|White Flare)$/.test(set) && kind !== 'full') return 'tinsel';
  if (c.area?.subject === 'foil' && d < 200704) return 'rainbow'; // Neo Destiny's Shining Pokémon and δ: the Pokémon itself is foil, without dots
  if (set === 'Legendary Collection') return 'starlight'; // once more, as every scan of them shows
  if (tag('basic-energy') && /^(EX )?(Holon Phantoms|Power Keepers)$/.test(set)) return 'rainbow'; // Emerald's have cosmos
  if (/^Prism Rare$/.test(rarity)) return 'sheen';
  // Regular Pokémon-EX, GX, V and the like have plain foil, not the pattern of their time.
  if (kind === 'full' && c.area?.subject === 'plain' && /\bGX\b/.test(name)) return 'web'; // like the holos of their time, all over the card
  if (kind === 'full' && d >= 201104 && (d < 202303 || /^Sword & Shield/.test(set))) return 'sheen';
  if (/Promo/.test(rarity) && kind !== 'full' && d >= 201104 && d < 201912 && !/stamp|prerelease/i.test(variant)) return 'cosmos';
  return from(HOLO, d);
}

// The sheet of signs, eight in a row.
const SIGNS = ['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'colorless', 'dragon', 'fairy', 'ball', 'master', 'R', 'burst', 'love', 'quick', 'friend', 'dusk'];
const typeOf = c => { const t = c.tags?.find(t => /-type$/.test(t))?.slice(0, -5); return SIGNS.includes(t) ? SIGNS.indexOf(t) : -1; };

// Where the logo is stamped on a Pokémon card, as parts of the card; measured on scans of real ones. On other cards it keeps its distance to the picture's corner.
const STAMPS = {
  'Team Rocket Returns': [7, .654, .379, .912, .456], Deoxys: [8, .499, .4, .899, .457], Emerald: [9, .446, .411, .9, .461], 'Unseen Forces': [10, .733, .42, .901, .4645], 'Delta Species': [11, .634, .4105, .897, .4575],
  'Legend Maker': [12, .664, .397, .915, .4605], 'Holon Phantoms': [13, .701, .389, .907, .462], 'Crystal Guardians': [14, .664, .376, .905, .4595], 'Dragon Frontiers': [15, .6, .4005, .908, .4585], 'Power Keepers': [16, .65, .373, .899, .453],
};
const PICTURE = [.928, .467]; // the lower right corner of the picture on a Pokémon card of that time
const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };

export function foilFx(c) {
  const key = patternOf(c), a = [typeOf(c), 0, 1, hash(c.pid ?? c.id)], out = { key, n: NUMBER.get(key), a, stamp: null, mark: null, gild: 0 }, set = (c.set ?? '').replace(/^EX /, ''), rare = /^(Rare|Holo Rare)$/.test(c.rarity), rev = isReverse(c), v = c.variant ?? '';
  if (key === 'none') return out;
  if (key === 'energies') { a[1] = set === 'Hidden Legends' ? 1 : 0; if (rev && rare && c.sp?.length) { if (set === 'Hidden Legends' && a[0] >= 0) out.mark = [.55, .98, .42, a[0]]; if (/^FireRed/.test(set)) out.mark = [.55, .98, .5, 11]; } }
  if (key === 'confetti') a[1] = set === 'Trading Card Game Classic' ? 1 : 0;
  if (key === 'sheen' && c.area?.kind === 'full') a[1] = /\bEX\b/.test(c.name) ? 1 : /\bV\b/.test(c.name) ? 2 : 0;
  if (key === 'balls') a[1] = set === 'Unseen Forces' ? 1 : 0;
  if (key === 'cosmos' && rev && c.d < 200205) a[1] = 1;
  if (key === 'symbols') { a[1] = c.d >= 201702 ? 1 : 0; if (a[0] < 0) a[0] = 11; }
  if ((key === 'chevron' || key === 'tiles') && a[0] < 0) a[0] = 11;
  if (key === 'parallel') {
    const which = [[/Master/, 12], [/Love/, 15], [/Quick/, 16], [/Friend/, 17], [/Dusk/, 18], [/Rocket/, 13], [/Energy|Symbol/, a[0] < 0 ? 11 : a[0]], [/./, 11]].find(([re]) => re.test(v))[1];
    a[0] = which; a[1] = /^(Black Bolt|White Flare)$|Energies$/.test(set) ? 0 : /^Prismatic/.test(set) ? 2 : 1;
  }
  if (key === 'etched') a[1] = c.d >= 201104 && c.d < 201612 ? 1 : c.d >= 202002 && c.d < 202303 ? 2 : 0;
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
const CELL = 128, ACROSS = 8, DOWN = 4;
let sheet;
export function signSheet() {
  if (sheet) return sheet;
  sheet = document.createElement('canvas'); sheet.width = CELL * ACROSS; sheet.height = CELL * DOWN;
  const g = sheet.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, sheet.width, sheet.height); g.lineCap = g.lineJoin = 'round';
  const fill = (d, on = 1) => { g.fillStyle = on ? '#fff' : '#000'; g.fill(new Path2D(d), 'evenodd'); }, line = (d, w = 1.5, on = 1) => { g.strokeStyle = on ? '#fff' : '#000'; g.lineWidth = w; g.stroke(new Path2D(d)); };
  const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, star = (n, R, r, turn = 0) => 'M' + [...Array(n * 2)].map((_, i) => { const a = (i / n + turn) * Math.PI, k = i % 2 ? r : R; return `${(12 + Math.sin(a) * k).toFixed(2)} ${(12 - Math.cos(a) * k).toFixed(2)}`; }).join('L') + 'z';
  const ball = (top = '') => { line(disc(12, 12, 9.6), 1.7); line('M2.500 12h6M15.500 12h6', 1.7); line(disc(12, 12, 3.3), 1.7); if (top) line(top, 1.5); };
  const DRAW = {
    grass() { fill('M12 1.500C16.500 5 19.500 9 19.500 13.500c0 4.600-3 8-7.500 8.500-4.500-.5-7.500-3.900-7.500-8.500C4.500 9 7.500 5 12 1.500z'); line('M12 6.500V23M12 13l4-4M12 13L8 9M12 18l4.800-4.500M12 18l-4.800-4.500', 1.3, 0); },
    fire() { fill('M13 1.500c.5 4.200 5.700 6.300 6.200 12.200.3 5-3.200 8.600-7.200 8.600s-7.500-3.300-7.200-8.200c.2-3 2.200-4.700 2.700-7.300 1.500 1 2.100 2.200 2.300 3.700C11.700 8.700 13 5.500 13 1.500z'); fill('M12.300 12.500c1.700 2 3 3.600 3 5.500a3.100 3.100 0 0 1-6.200 0c0-1.700 1-2.600 1.500-4 .6.500.9 1 1 1.600.5-.9.8-1.900.7-3.100z', 0); },
    water() { fill('M12 1.500c4.200 6 7.400 9.700 7.400 13.700a7.400 7.400 0 0 1-14.800 0c0-4 3.200-7.700 7.400-13.700z'); line('M8.300 15.500a4 4 0 0 0 4 3.700', 1.7, 0); },
    lightning() { fill('M15 1.500L4.500 13.700h6L7.700 22.500 19.700 9.300h-6.300z'); },
    psychic() { fill('M1.800 12C5 6.500 8.500 4.300 12 4.300s7 2.200 10.200 7.700c-3.200 5.500-6.700 7.700-10.200 7.700S5 17.500 1.800 12z'); fill(disc(12, 12, 5.5), 0); fill(disc(12, 12, 3.6)); fill(disc(12, 10.800, 1.3), 0); },
    fighting() { for (let i = 0; i < 4; i++) fill(`M${3.8 + i * 4.2} 5a1.700 1.700 0 0 1 3.500 0v7.500h-3.500z`); fill('M3.800 13.700h16.400v4a4.500 4.500 0 0 1-4.500 4.500H8.300a4.500 4.500 0 0 1-4.500-4.500z'); line('M13.500 13.700v3.600H7', 1.4, 0); },
    darkness() { fill(disc(12, 12, 10)); fill(disc(12, 9, 5.8), 0); fill('M8.800 13.800a5.800 5.800 0 0 1 6.400 0 5.800 5.800 0 0 1-6.400 0z', 0); },
    metal() { fill('M3 5.500h18l1 2.500-9 13.500h-2L2 8z'); fill('M8.300 9.200h7.400L12 15.400z', 0); line('M3 9.500l4.500-1M21 9.500l-4.500-1M12 22v-5', 1.5, 0); },
    colorless() { fill(star(6, 10.8, 5)); },
    dragon() { fill('M3.500 20.500C2.500 11 8 3.500 20.500 2.500 15.500 5.500 12.500 8.500 11.800 12.500c3-2.700 6-3.300 9.700-2.700C15.500 12.500 12.200 17 12 22.500c-3-2.300-5.500-2.700-8.500-2z'); },
    fairy() { fill('M12 9C9.500 2 2.500 2.500 2.500 8c0 4 4 5.500 7.500 5C7 15 5.500 18.500 7.500 22c2.700-1.200 4.200-4 4.500-7.500.3 3.500 1.800 6.300 4.500 7.500 2-3.500.5-7-2.500-9 3.500.5 7.500-1 7.500-5 0-5.500-7-6-9.500 1z'); fill(disc(12, 11.5, 1.5), 0); },
    ball() { ball(); }, master() { ball('M9.600 7V3.900l2.400 2 2.400-2V7'); fill(disc(6.300, 7, 1.700)); fill(disc(17.700, 7, 1.700)); },
    R() { fill('M4.500 2.500h10a6.600 6.600 0 0 1 3.200 12.300l3.800 6.700h-6.700l-3.300-6h-1.200v6H4.500zM10.300 7.200v4h3.400a2 2 0 0 0 0-4z'); },
    burst() { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + .17 * (i % 3), r = [10.5, 7, 8.8][i % 3], s = 2.200; line(`M${12 + Math.sin(a) * s} ${12 - Math.cos(a) * s}L${12 + Math.sin(a) * r} ${12 - Math.cos(a) * r}`, .8); } fill(disc(12, 12, 1.4)); },
    love() { ball('M12 8.700C8.500 6.500 9 3.900 10.700 3.900c.7 0 1.300.6 1.300 1.200 0-.6.600-1.200 1.300-1.200 1.700 0 2.200 2.600-1.300 4.800z'); }, quick() { ball('M5 5.500L9 9M19 5.500L15 9M5 18.500L9 15M19 18.500L15 15'); }, friend() { ball(); fill(disc(7, 7.200, 1.700)); fill(disc(17, 7.200, 1.700)); fill(disc(12, 4.800, 1.600)); }, dusk() { ball('M4 8.500h5.500M20 8.500h-5.500M12 2.500v4'); },
  };
  SIGNS.forEach((s, i) => { g.setTransform(4, 0, 0, 4, i % ACROSS * CELL + 16, Math.floor(i / ACROSS) * CELL + 16); DRAW[s](); }); g.setTransform(1, 0, 0, 1, 0, 0);
  const pic = g.getImageData(0, 0, sheet.width, sheet.height), d = pic.data, w = sheet.width, h = sheet.height; let a = new Uint8Array(w * h), b = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4];
  // Two rounds of a box blur, each along x and then along y.
  const R = 2, blur = (s, t, n, step, m, next) => { for (let j = 0; j < m; j++) { let sum = 0; const o = j * next; for (let i = -R; i <= R; i++) sum += s[o + Math.max(0, i) * step]; for (let i = 0; i < n; i++) { t[o + i * step] = sum / (2 * R + 1); sum += s[o + Math.min(n - 1, i + R + 1) * step] - s[o + Math.max(0, i - R) * step]; } } };
  for (let k = 0; k < 2; k++) { blur(a, b, w, 1, h, w); blur(b, a, h, w, w, 1); }
  for (let i = 0; i < a.length; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = a[i];
  g.putImageData(pic, 0, 0);
  return sheet;
}

// ── outlines ── On most holos the Pokémon itself is printed over opaque white, and only what's behind it is foil (area.subject in ../foil.js). data/masks/<group>.json
// has a small outline for each of a group's cards, 0.1 KB each, read when the first card of that group shows. A card without one shines all over.
// Its first letter is its size: w, the picture, or t, the whole card.
const SIZES = { w: [96, 64], t: [64, 90] };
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
    if (!groups.has(gid)) groups.set(gid, fetch(`data/masks/${gid}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }));
    outlines.set(pid, groups.get(gid).then(all => { const t = all[pid]; if (!t || (t[0] === 't') !== (area.at[3] - area.at[1] > .9)) return null; const [w, h] = SIZES[t[0]], data = outlineOf(t.slice(1), w, h); for (let i = 0; i < data.length; i++) data[i] *= 255; return { w, h, data }; }).catch(() => { groups.delete(gid); outlines.delete(pid); return null; }));
  }
  return outlines.get(pid);
}
// How it counts in the shader. The big flakes of cracked ice and confetti show through a little.
export const maskedAs = c => c.area.subject === 'foil' ? 2 : /^(ice|confetti)$/.test(patternOf(c)) ? 1.22 : 1.04;

// ── the shader ── u: a point of the card, in card widths from its top left. H: from there to the light, also in card widths, flattened far away.
// Each pattern gives the light it sends back (rgb) and its own tone when nothing shines on it (a, 1 for none).
export const FOILFX = `
  #ifdef FX
  const float fx = float(FX); // one program for each pattern: the others fall away when it's compiled
  #else
  uniform float fx;
  #endif
  uniform float gild, stampColor, masked; uniform vec4 fxa, stampBox, mark; uniform sampler2D signs, stamp;
  float fxK = 1., fxW; // screen pixels to one of the card's, for soft edges; the card's width in screen pixels
  float fxH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float fxDown(float a, float b, float x){ return 1. - smoothstep(b, a, x); }
  vec3 fxSpec(float t){ vec3 k = clamp(abs(fract(t + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); return k * .9 + .1; }
  float fxLit(float x, float w){ return smoothstep(1. - w, 1., abs(fract(x) * 2. - 1.)); }
  float fxNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fxH(i), fxH(i + vec2(1., 0.)), f.x), mix(fxH(i + vec2(0., 1.)), fxH(i + 1.), f.x), f.y); }
  mat2 fxTurn(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  // One sign of the sheet; q runs from -.5 to .5 over it, px is its width in pixels.
  float fxSign(vec2 q, float i, float px){
    vec2 k = clamp(q, -.6, .6); float w = clamp(7. / px, .05, .45), row = floor(i / 8. + .01);
    float s = texture2D(signs, vec2((i - row * 8. + .5 + k.x * .75) / 8., 1. - (row + .5 + k.y * .75) / 4.)).r;
    return smoothstep(.5 - w, .5 + w, s) * step(max(abs(q.x), abs(q.y)), .56);
  }
  // Rainbow streaks at odd distances from the light, as on mirror foil.
  vec3 fxBeams(float x, float w){ float i = floor(x), r = fxH(vec2(i, 3.1)), k = (fract(x) - .32 - .36 * r) / (w * (.55 + .7 * r)), b = max(0., 1. - k * k); return fxSpec(.38 + .42 * k) * b * (.35 + .65 * fxH(vec2(i, 7.7))); }
  // Dots of one size of grid: each has its own angle, so each lights up at its own moment.
  vec3 fxDots(vec2 u, vec2 H, float pitch, float seed, float share, float small, float big, float soft){
    vec2 g = u / pitch, id = floor(g); float a = fxH(id + seed), b = fxH(id + seed + 3.7), c = fxH(id + seed + 7.1), R = mix(small, big, b * b), px = 1. / (pitch * fxW);
    float d = length(fract(g) - .5 - (vec2(c, fract(c * 7.3 + a)) - .5) * (1. - 2. * R)), m = step(a, share) * fxDown(R + px + soft * R, max(0., R - px - soft * R), d);
    return m * (.22 + .78 * fxLit(b * 5. + dot(H, vec2(c, a) * 2.6 - 1.3), .75)) * mix(vec3(1.), fxSpec(c * .35 + dot(H, vec2(.62, .5))), .72);
  }
  vec3 fxWeave(vec2 u, vec2 H, float s){ vec2 g = u * vec2(30., 88.) + vec2(fxH(vec2(floor(u.y * 88.), s)) * 5., 0.), id = floor(g), f = fract(g); float a = fxH(id + s), b = fxH(id + s + 4.), soft = clamp(88. / fxW * 2. - .35, 0., 1.); return mix(vec3(1.), fxSpec(b * .4 + dot(H, vec2(.6, .5))), .55) * step(.5, a) * fxLit(b * 5. + dot(H, vec2(1.1, 1.7)), .6) * fxDown(1., .45, abs(f.x * 2. - 1.)) * mix(fxDown(.95, .35, abs(f.y * 2. - 1.)), .55, soft); }
  // Upright lines: neighbors lean nearly the same way, so a few of them light up together, one color after the other.
  vec3 fxUpright(vec2 u, vec2 H){
    float x = u.x * 104., i = floor(x), a = fxH(vec2(i, 1.7)), v = i / 104., w = fxNoise(vec2(v * 9., 4.)), t = fract(w * 4.4 + v * 3.1 + (a - .5) * .14 + H.x * 1.3 + H.y * .22 + (u.y - .3) * (fxNoise(vec2(v * 21., 8.)) - .5) * 1.3), s = (t - .22) / .56, d = s * 2. - 1.;
    float l = max(0., 1. - d * d), k = clamp(104. / fxW * 1.6 - .25, 0., 1.), gap = mix(.45 + .55 * sin(fract(x) * 3.1416), .8, k);
    return fxSpec(mix(s, s * s * (3. - 2. * s), .7) * .76 - .03) * l * (.45 + .55 * a) * gap + .07 * gap;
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
  vec4 fxFoil(vec2 u, vec2 H){
    vec3 F = vec3(0.); float tone = 1.;
    if (fx < 8.5) {
      if (fx < 1.5) { // starlight: soft stars of different sizes
        for (int i = 0; i < 2; i++) {
          float k = float(i), pitch = k < .5 ? .150 : .070; vec2 g = u / pitch + k * 3.3, id = floor(g); float a = fxH(id + 11.), b = fxH(id + 5.), c = fxH(id + 2.); vec2 d = fxTurn(b - .5) * (fract(g) - .5 - (vec2(b, c) - .5) * .34) / (.55 + .45 * a), e = abs(d), o = abs(vec2(d.x + d.y, d.x - d.y)) * .707;
          float r = length(d), star = exp(-e.x * 26. - e.y * 5.) + exp(-e.y * 26. - e.x * 5.) + .7 * (exp(-o.x * 30. - o.y * 9.) + exp(-o.y * 30. - o.x * 9.)) + .9 * exp(-r * r * 90.);
          F += star * step(a, .82) * fxDown(.5, .36, r) * (.15 + 1.1 * fxLit(c * 4. + dot(H, vec2(a, b) * 2.4 - 1.2), .8)) * mix(vec3(1.), fxSpec(b + dot(H, vec2(.5, .4))), .75);
        }
        F = F * .9 + (fxWeave(u, H, 3.) + fxWeave(u.yx, H.yx, 8.)) * .55 + .08 * fxSpec(dot(H, vec2(.7, .5)) + .1); // and between them short glints, level and upright, like woven cloth
      } else if (fx < 2.5) { // cosmos: specks, dots and a few large discs
        F = fxDots(u, H, .036, 1., .62, .10, .30, .2) + fxDots(u + .017, H, .085, 21., .55, .08, .30, .15) + .62 * fxDots(u + .05, H, .21, 43., .5, .10, .36, .3) + .11 * fxSpec(dot(H, vec2(.62, .5)) + .15);
      } else if (fx < 3.5) { // fireworks: bursts of short fibers
        for (int i = 0; i < 2; i++) {
          float k = float(i); vec2 g = fxTurn(k * .6) * u / .19 + k * .5, id = floor(g), d = fract(g) - .5 - (vec2(fxH(id + 3.), fxH(id + 9.)) - .5) * .3; float r = length(d) + .001, n = 34. + 30. * step(.22, r), a = atan(d.y, d.x) / 6.2832 * n, j = floor(a), b = fxH(id + vec2(j, step(.22, r) * 9. + k * 31.));
          float w = 6.2832 * r / n, line = fxDown(.5, .12, abs(fract(a) - .5)) * fxDown(.72, .5, r) * smoothstep(b * .22, b * .22 + .05, r);
          F += line * (.14 + fxLit(b * 1.3 + dot(H, d / r) * .55, .8)) * mix(vec3(1.), fxSpec(dot(H, vec2(.8, 1.2)) + fxH(id) * .35 + b * .10 + .5), .70) * .8;
        }
        F *= 1.15; tone = .80;
      } else if (fx < 4.5) { // plain foil: one soft rainbow, finely brushed
        float x = dot(H, vec2(.38, .72)) + .05 * sin(u.x * 8. + u.y * 5.), b = fxH(vec2(floor(u.x * 90. + u.y * 26.), 3.));
        F = fxSpec(x * 1.15 + .02 * b) * (.34 + .24 * fxLit(x * 1.3 + .08 * b, 1.)) * (.86 + .14 * b); 
      } else if (fx < 5.5) { // energy symbols between specks
        float rows = fxa.y, pitch = rows > .5 ? .100 : .086; vec2 g = u / pitch + vec2(rows * .5 * mod(floor(u.y / pitch), 2.), 0.), id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), c = fxH(id + 5.), s = rows > .5 ? .66 : .48 + .40 * b;
        vec2 q = fxTurn(rows > .5 ? 0. : (a - .5) * 1.1) * (fract(g) - .5 - (vec2(b, c) - .5) * (1. - s) * (1. - rows)) / s; float m = fxSign(q, floor(c * 8.99), s * pitch * fxW), l = fxLit(a * 3. + dot(H, vec2(b, c) * 2.4 - 1.2), .85);
        F = m * (.42 + .58 * l) * mix(vec3(1.), fxSpec(dot(H, vec2(.6, .5)) + a * (.16 + .24 * rows)), .60) + (1. - rows) * (1. - m) * .8 * fxDots(u, H, .034, 1., .5, .08, .24, .2) + .09 * fxSpec(dot(H, vec2(.6, .5)));
        tone = mix(.96, 1.05, m);
      } else if (fx < 6.5) { // pinwheels: squares of eight blades
        vec2 g = u / .0625, id = floor(g), f = fract(g) - .5, e = abs(f); float s = f.x > 0. ? (f.y > 0. ? (e.x > e.y ? 0. : 1.) : (e.x > e.y ? 7. : 6.)) : (f.y > 0. ? (e.x > e.y ? 3. : 2.) : (e.x > e.y ? 4. : 5.));
        float ang = (s + .5) * .7854, edge = min(min(e.x, e.y), abs(e.x - e.y) * .707), px = 1. / (.0625 * fxW), blade = smoothstep(.022, .040 + px, edge), a = dot(H, vec2(cos(ang), sin(ang))), alt = mod(s, 2.);
        float l = fxLit(a * .55 + alt * .5 + .10 * fxH(id), .9);
        F = blade * (.06 + .58 * l) * (.55 + .45 * smoothstep(.02, .42, max(e.x, e.y))) * mix(vec3(1.), fxSpec(dot(H, vec2(.55, .55)) + a * .22 + s * .03), .5); tone = mix(.80, .86 + .16 * l, blade);
      } else if (fx < 7.5) { // balls and stars
        float round3 = fxa.y, pitch = .158; vec2 g = u / pitch; g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), c = fxH(id + 5.), s = .50 + .28 * b; vec2 q = fract(g) - .5 - (vec2(b, c) - .5) * (1. - s) * .9;
        float star = step(.62, a) * (1. - round3), i = mix(11., 14., star); s = mix(s, .9, star); q = fxTurn(star > .5 ? a * 6. : (round3 > .5 ? (a - .5) * 5. : (a - .5) * .5)) * q / s; float m = fxSign(q, i, s * pitch * fxW), r = length(q), disc = fxDown(.42, .40, r) * (1. - star), l = fxLit(a * 2. + dot(H, vec2(b, c) * 2. - 1.), 1.);
        vec3 hu = fxSpec(dot(H, vec2(.6, .5)) + a * .2 + round3 * (q.x - q.y) * .5); float shade = round3 > .5 ? .35 + .65 * fxDown(.62, .05, length(q - vec2(-.12, -.14))) : .30 + .25 * step(q.y, 0.);
        F = (m * .75 + disc * shade * .75) * (.38 + .62 * l) * mix(vec3(1.), hu, .6 + .25 * round3) + (1. - disc) * .7 * fxDots(u, H, .031, 1., .30, .05, .17, .1) + .17 * fxSpec(dot(H, vec2(.6, .5)));
        tone = 1. + .06 * disc;
      } else { // mirror: dark, with streaks of rainbow
        F = fxBeams(H.x * 5.6 + 40.2, .27) * .95 + .07 + .16 * exp(-H.x * H.x * 9.); tone = .74;
      }
    } else if (fx < 16.5) {
      if (fx < 9.5) { // the card's type, in many sizes, or in rows beside a large one
        float m, big = 0.; vec3 B = fxBeams(H.x * 5.2 + 40.2, .34);
        if (fxa.y > .5) { vec2 g = vec2(u.x / .100, u.y / .094); g.x += .5 * mod(floor(g.y), 2.); m = fxSign((fract(g) - .5) / .92, fxa.x, .092 * fxW); big = fxSign((u - vec2(.66, 1.02)) / .74, fxa.x, .74 * fxW); m = mix(m, 1. - m, big); }
        else { vec2 g = fxTurn(.35) * u / .19, id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), s = .46 + .54 * b * b; m = fxSign(fxTurn(a * 6.) * (fract(g) - .5 - (vec2(a, b) - .5) * (1. - s)) / s, fxa.x, s * .19 * fxW); }
        F = B * (.45 + .5 * m) + .07 + .26 * m * (.35 + .65 * fxLit(H.x * .9 + H.y * .4 + .1, 1.)) + .12 * exp(-H.x * H.x * 9.); tone = mix(.76, 1., m);
      } else if (fx < 10.5) { // tiles that point up, each with the type
        float n = 8.2, x = u.x * n + .1, col = floor(x), fxx = fract(x) - .5, y = u.y * n * .80 + .5 * mod(col, 2.) - (.5 - abs(fxx)) * .62 + .3, row = floor(y), t = fxH(vec2(col, row) + 4.), px = n / fxW; float e = min(min(.5 - abs(fxx), fract(y)), 1. - fract(y));
        float m = fxSign(vec2(fxx, (fract(y) + (.5 - abs(fxx)) * .62 - .80) / .80) / .52, fxa.x, .52 / n * fxW), l = fxLit(t * 1.5 + H.x * .35 + H.y * .55, 1.);
        l = mix(l, t, .35); F = vec3(.02 + .27 * l) * mix(vec3(1.), fxSpec(H.x * .8 + H.y * .5 + t * .1), .18) * (1. - .80 * m) + .06 * m * (1. - l); F *= smoothstep(0., px * 1.6, e) * .4 + .6; tone = mix(.62, 1., l) * mix(1., .80, m);
      } else if (fx < 11.5) { // pebbles with the type here and there, and a large one in a ring
        vec2 v = u + .010 * vec2(sin(u.y * 31. + 2. * sin(u.x * 17.)), sin(u.x * 29. + 1.7)); vec2 g = v / .092, s = vec2(1., 1.732), a = mod(g, s) - s * .5, b = mod(g + s * .5, s) - s * .5, h = dot(a, a) < dot(b, b) ? a : b, id = floor((g - h) * 2. + .5), k = abs(h);
        float px = 1. / (.092 * fxW), d = .5 - max(k.x, dot(k, s * .5)), r = fxH(id + 3.), peb = smoothstep(.035, .035 + px * 1.5 + .02, d), c = length(u - vec2(.76, 1.04)), ring = fxDown(.206, .203, c), core = fxDown(.128, .125, c), an = atan(u.y - 1.04, u.x - .76) * 2.865, m = fxSign(fxTurn((r - .5) * 1.4) * h / .62, fxa.x, .057 * fxW) * step(.55, r) * (1. - ring);
        float seg = smoothstep(.04, .10, .5 - abs(fract(an) - .5)) * smoothstep(.134, .140, c); peb = mix(peb, seg, ring * (1. - core)); peb = mix(peb, 1., core); r = mix(r, fxH(vec2(floor(an), 2.)), ring * (1. - core)); m = max(m, core * fxSign((u - vec2(.76, 1.04)) / .20, fxa.x, .20 * fxW)); r = mix(r, .2, core);
        float l = fxLit(r * .9 + H.x * .45 + H.y * .6, 1.); F = (peb * (.10 + .42 * l) * (1. - .75 * m)) * mix(vec3(1.), fxSpec(H.y * .75 + H.x * .25 + r * .08), .45) + .06; tone = mix(.76, 1., peb) * mix(1., .72, m);
      } else if (fx < 12.5) { F = fxTinsel(u, H) * 1.3; tone = .84; } // tinsel
      else if (fx < 13.5) { F = fxUpright(u, H) * 1.1; tone = .86; } // upright lines
      else if (fx < 14.5) { // sheen, along the diagonal: falling, or rising on Pokémon-V
        if (fxa.y > .5 && fxa.y < 1.5) F = fxColumns(u, H, 95.) + .07 + .12 * exp(-H.x * H.x * 6.); // on Pokémon-EX upright, through all colors from top to bottom
        else { vec2 v = vec2(.707, fxa.y > 1.5 ? .707 : -.707); float x = dot(H, v), b = fxH(vec2(floor(dot(u, v) * 99.), 2.)); F = (fxa.y > 1.5 ? fxBeams(x * 4.6 + 40.4, .36) : fxBeams(x * 3.3 + 40.4, .52)) * (.70 + .22 * b) + .10 * fxSpec(x) + .05; } }
      else if (fx < 15.5) { float x = H.y + .03 * sin(u.x * 6.), b = fxH(vec2(floor(u.y * 80.), 2.)); F = fxBeams(x * 2.9 + 40.7, .62) * (.62 + .16 * b) + .12 * fxSpec(x * .9 + .3) + .04; } // mirage: the same, level
      else { // water web: long loops like the grain of wood, rising to the right, a rainbow across each
        float a = u.x * .87 + u.y * .50, b = u.x * .50 - u.y * .87, n = fxNoise(vec2(a * 4.6, b * 1.7) + 3.) + .22 * fxNoise(vec2(a * 13., b * 3.6) + 9.), x = n * 1.7 + dot(H, vec2(.87, .50)) * .9, l = fxLit(x * 1.15 + .15, 1.);
        F = mix(vec3(1.), fxSpec(x * 1.7 + n * .5 + .1), .94 - .30 * l * l * l * l) * (.09 + .78 * l * (.55 + .45 * fxLit(x * 2.9 + n, .9))) * (.86 + .14 * fxH(floor(u * 170.))); tone = .86; }
    } else {
      if (fx < 17.5) { // cracked ice
        vec2 v = u + .02 * sin(u.yx * 17. + vec2(0., 2.)); vec3 a = vec3(dot(v, vec2(.94, .34)) * 7.5, dot(v, vec2(-.30, .95)) * 6.6, dot(v, vec2(.72, -.69)) * 5.7); a += .32 * sin(a * 2.3 + vec3(1., 3., 5.)); vec3 i = floor(a), f = abs(fract(a) - .5); float e = .5 - max(f.x, max(f.y, f.z));
        float r = fxH(i.xy + i.z * 7.3), s = fxH(i.yz + i.x * 3.1), t = fxH(i.zx + 9.), l = fxLit(r * 3. + dot(H, vec2(s, t) * 2.8 - 1.4), .62);
        F = (.10 + .10 * s + l * (.45 + .5 * t)) * mix(vec3(1.), fxSpec(s * .5 + dot(H, vec2(.6, .5))), .55); F *= .75 + .25 * smoothstep(0., 7. / fxW, e); tone = .9 + .1 * s;
      } else if (fx < 18.5) { // crosshatch
        vec2 g = vec2(u.x + u.y, u.x - u.y) * .707 / .0165, i = floor(g), f = abs(fract(g) - .5); float px = 1. / (.0165 * fxW), a = fxH(vec2(i.x, floor(g.y / 9. + fxH(vec2(i.x, 1.)) * 5.))), b = fxH(vec2(floor(g.x / 9. + fxH(vec2(i.y, 2.)) * 5.), i.y) + 7.), soft = clamp(px * 1.4, 0., .8);
        vec2 l = mix(vec2(fxDown(.46, .12, f.x), fxDown(.46, .12, f.y)), vec2(.55), soft); float x = dot(H, vec2(.707, .707)), y = dot(H, vec2(.707, -.707));
        F = l.x * fxLit(a * .6 + x * .8 + .1, .9) * a * mix(vec3(1.), fxSpec(x * 1.1 + a * .2), .55) + l.y * fxLit(b * .6 + y * .8 + .1, .9) * b * mix(vec3(1.), fxSpec(y * 1.1 + b * .2 + .3), .55); F = F * .95 + .08; tone = .93;
      } else if (fx < 19.5) { // confetti: little squares
        for (int i = 0; i < 2; i++) { float k = float(i); vec2 g = fxTurn(k * .5 + .1) * u / ((.034 + k * .012) * (1. - .55 * fxa.y)) + k * 7.5, id = floor(g); float a = fxH(id + 3.), b = fxH(id + 8.), c = fxH(id + 1.); vec2 q = abs(fxTurn(a * 3.) * (fract(g) - .5 - (vec2(b, c) - .5) * .3)); float px = 26. / fxW, m = step(c, .8) * fxDown(.24 + .08 * b + px * .5, .24 + .08 * b - px * .5, max(q.x, q.y));
          F = max(F, m * (.12 + .88 * fxLit(a * 4. + dot(H, vec2(b, c) * 3. - 1.5), .62)) * mix(vec3(1.), fxSpec(b + dot(H, vec2(.4, .3))), .78)); } F += .05;
      } else if (fx < 20.5) { // balls or symbols: in rows, or one large one
        float m, top = 0., l; vec3 hu = fxSpec(H.y * .8 + H.x * .5);
        if (fxa.y < .5) { float y = u.y / .208 - .35, row = floor(y), x = u.x / .192 - .35, col = floor(x), s = mod(col + row, 2.) > .5 ? .58 : 1.; vec2 q = (vec2(fract(x), fract(y)) - .5) * vec2(.192, .208) / (.170 * s); m = fxSign(q, fxa.x, .170 * s * fxW); float r = length(q); top = fxDown(.40, .38, r) * step(q.y, -.03) * step(.17, r); l = fxLit(col * .13 + H.x * .5 + H.y * .4, 1.);
          F = m * (.30 + .65 * l) * mix(vec3(1.), hu, .5) + top * (fxDots(u, H, .012, 1., .8, .2, .5, .1) * .9 + .15) + .07; tone = mix(.80, 1., max(m, top)); }
        else { float big = fxa.y > 1.5 ? .52 : .44; vec2 q = (u - vec2(.5, .94)) / big; m = fxSign(q, fxa.x, big * fxW) * (fxa.y > 1.5 ? .55 : 1.); l = fxLit(H.x * .4 + H.y * .4 + .1, 1.); F = vec3(.09) + m * (.24 + .34 * l) * mix(vec3(1.), hu, .4) + fxBeams(H.y * 2.4 + 40.3, .6) * .30; tone = mix(.80, 1., m);
          if (fxa.y > 1.5) { vec2 v = u + .012 * sin(u.yx * 21.); vec3 a = vec3(dot(v, vec2(.9, .3)), dot(v, vec2(-.25, .95)), dot(v, vec2(.7, -.6))) * vec3(8., 8.6, 5.); vec3 i = floor(a); float r = fxH(i.xy + i.z * 5.); F += (.05 + .32 * fxLit(r * 2. + H.x * .7 + H.y * .5, .9)) * mix(vec3(1.), fxSpec(r * .4 + H.y), .5); } }
      } else if (fx < 21.5) { // etched, with the stripes of its time on top
        vec4 e = fxGrain(u, H); vec3 B = fxa.y > 1.5 ? fxBeams(dot(H, vec2(.707, .707)) * 4.6 + 40.4, .36) * .95 : fxa.y > .5 ? fxColumns(u, H, 330.) * .85 : fxBeams(dot(H, vec2(.6, -.8)) * 2.6 + 40.4, .6) * .34; F = e.rgb + B * (.55 + .45 * e.w); tone = .90 + .10 * e.w;
      } else { // gold and rainbow: grooves full of fine glitter
        vec4 e = fxGrain(u, H); float dust = fxH(floor(u * min(300., fxW * .55)) + 5.); dust *= dust; dust *= dust;
        if (fx < 22.5) { float l = max(e.r, max(e.g, e.b)); F = vec3(1., .80, .42) * (l * .80 + .10 + .26 * fxLit(dot(H, vec2(.5, .6)) + .1, .9) + .42 * dust) + .10 * e.rgb; tone = .86 + .10 * e.w; }
        else { float x = dot(H, vec2(.35, .5)) + u.x * .30 + u.y * .34; F = fxSpec(x) * (.14 + .20 * e.w + .45 * dust) + e.rgb * .5; tone = .95; } }
    }
    return vec4(F, tone);
  }
  vec4 fxFoil2(vec2 u, vec2 H){
    vec3 F = vec3(0.); float tone = 1.;
    if (fx < 24.5) { // beams that rise to the right, and small stars that flash where the light is close
      float x = dot(H, vec2(.80, .60)), b = fxH(vec2(floor((u.x * .8 + u.y * .6) * 80.), 2.)); F = fxBeams(x * 6.6 + 40.4, .39) * (.80 + .22 * b) + .10 * fxSpec(x * .8 + .2) + .05;
      for (int i = 0; i < 2; i++) { float k = float(i), pitch = k < .5 ? .105 : .062; vec2 g = u / pitch + k * 4.3, id = floor(g); float a = fxH(id + 11.), r = fxH(id + 5.), c = fxH(id + 2.); vec2 d = fract(g) - .5 - (vec2(r, c) - .5) * .5, e = abs(d) / (.55 + .45 * a); float px = 1. / (pitch * fxW), star = max(fxDown(.30, .10, e.x + e.y * 5.) , fxDown(.30, .10, e.y + e.x * 5.)) + fxDown(.10 + px, .04, length(e));
        F += min(star, 1.) * step(a, .62) * fxLit(c * 5. + dot(H, vec2(a, r) * 3.4 - 1.7), .42) * mix(vec3(1.), fxSpec(r + dot(H, vec2(.4, .3))), .8) * .95; }
      tone = .97;
    } else if (fx < 25.5) { // rows of small pyramids
      vec2 g = u / .066, id = floor(g), f = fract(g) - .5, e = abs(f); vec2 n = e.x > e.y ? vec2(sign(f.x), 0.) : vec2(0., sign(f.y)); float r = fxH(id + 3.), px = 1. / (.066 * fxW), edge = min(.5 - max(e.x, e.y), abs(e.x - e.y) * .707), a = dot(H, n), l = fxLit(a * .75 + r * .22 + (n.x + n.y) * .13 + .1, .85);
      l = mix(l, r, .35); F = (.05 + .46 * l) * mix(vec3(1.), fxSpec(dot(H, vec2(.5, .4)) + a * .22 + r * .15), .55) * (.80 + .20 * smoothstep(0., px * 1.5 + .02, edge)); tone = mix(.90, 1., l);
    } else { // Poké Balls in rings with six corners
      float c = floor(u.x / .257 + .72); vec2 q = vec2(u.x / .257 + .22 - c, fract(u.y / .222 + .5 * mod(c, 2.) + .35) - .5) * vec2(.257, .222) / .108, a = abs(q); float w = .018 + .7 / (.108 * fxW), h = max(a.y, a.x * .866 + a.y * .5) / .866, r = length(q);
      float line = fxDown(.045 + w, .045 - w * .5, abs(h - .97)) + fxDown(.030 + w, .030 - w * .5, abs(h - .78)) + fxDown(.035 + w, .035 - w * .5, abs(r - .50)) + fxDown(.030 + w, .030 - w * .5, abs(r - .18)) + fxDown(.030 + w, .030 - w * .5, a.y) * step(r, .5) * step(.18, r) + fxDown(.05 + w, .05 - w * .5, a.y) * step(1., h) * step(a.x, 1.3);
      line = min(line, 1.); F = (fxBeams(H.x * 3.1 + 40.4, .50) * .42 + .10 + .22 * fxLit(H.x * .5 + H.y * .5 + .1, 1.)) * (1. - .72 * line); tone = mix(.96, .60, line);
    }
    return vec4(F, tone);
  }
  vec3 fxDodge(vec3 c, vec3 f){ return min(vec3(1.), c / max(vec3(.07), 1. - f)); }

  // The card's color c at pixel p with its foil on it. at: where the light stands, in the card's pixels. m: how much of p is foil.
  vec3 foiled(vec3 c, vec2 p, vec2 size, vec2 at, float m){
    if (fx < .5) return c;
    fxW = size.x * fxK; vec2 u = p / size.x, h = (at - p) / size.x, lp = clamp(at, vec2(0.), size), n = (lp - p) / size.x, H = h * inversesqrt(1. + .22 * dot(h, h)); float close = .38 + .62 * exp(-length((at - lp) / size) * 1.1), pool = close * (.34 + .66 * exp(-dot(n, n) * 1.7));
    if (fx > 19.5 && fx < 20.5 && fxa.y < .5) m = max(m, .38); // the rows of balls run over the picture too, faintly
    
    #ifdef FX
    #if FX > 23
    vec4 f = fxFoil2(u, H);
    #else
    vec4 f = fxFoil(u, H);
    #endif
    #else
    vec4 f = fx > 23.5 ? fxFoil2(u, H) : fxFoil(u, H);
    #endif
    vec3 F = min(f.rgb * pool * 1.18, vec3(.95));
    // A little glitter over the flat ones.
    if ((fx > 20.5 && fx < 23.5) || (fx > 13.5 && fx < 16.5) || (fx > 3.5 && fx < 4.5)) {
      vec2 g = p / max(4.4, size.x * .011), id = floor(g); float a = fxH(id), b = fxH(id + 3.1);
      F = min(F + (fx > 20.5 ? .75 : .5) * pool * fxDown(.12 + .16 * b, .04, length(fract(g) - .5 - (vec2(b, fxH(id + 7.7)) - .5) * .5)) * fxLit(a * 7. + dot(H, vec2(b, a) * 4. - 2.), .34) * mix(vec3(1.), fxSpec(a), .5), vec3(.96));
    }
    // On white paper light can only take away, so there the color shows as a tint.
    float white = min(c.r, min(c.g, c.b)), top = max(F.r, max(F.g, F.b)), L = dot(c, vec3(.3, .59, .11));
    // Black ink hides the foil, so letters stay dark; in the picture some light gets through.
    float words = fx > 21.5 && fx < 23.5 ? 1. : max(smoothstep(.62, .72, u.y), fxDown(.16, .11, u.y)), ink = max(c.r, max(c.g, c.b)); F *= mix(.55 + .45 * smoothstep(.16, .50, ink), .12 + .72 * smoothstep(.32, .80, ink), words); top = max(F.r, max(F.g, F.b));
    vec3 base = c * mix(1., .84, L) * mix(1., f.a, .8), lit = fxDodge(base, F * (1. - .42 * L)) * (1. - (top - F) * white * (fx > 12.5 && fx < 14.5 || fx > 15.5 && fx < 16.5 || fx > 23.5 && fx < 24.5 ? .80 : .50));
    // The printing over foil is thin: also where it's dark, some light comes back. Most where only the Pokémon is foil: scans show it black, but in the hand it lights up.
    lit += F * (masked > 1.995 ? .42 : .17 * (1. - words)) * (1. - lit) * (1. - .6 * L);
    c = mix(c, lit, m);
    #if !defined(FX) || defined(FXMORE)
    float gold = fxLit(h.x * .35 + h.y * .3 + u.x * .9, 1.);
    if (mark.z > .001) { float s = fxSign((u - mark.xy) / mark.z, mark.w, mark.z * fxW); c = mix(c, fxDodge(c * .80, vec3(.16 + .5 * gold) * mix(vec3(1.), fxSpec(H.y + H.x), .5) * close), s * .75); }
    if (gild > .5 && u.y > .036 && u.y < .108 && u.x > .045 && u.x < .875) { float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(.93, .80, .28) * (.62 + .62 * gold * close) + .12 * gold, gild > 1.5 && (gild < 2.5 || u.x > .64) ? smoothstep(.70, .84, l) : fxDown(.52, .30, l)); }
    if (stampBox.z > .001) { vec2 q = (p / size - stampBox.xy) / (stampBox.zw - stampBox.xy); vec4 s = texture2D(stamp, vec2(q.x, 1. - q.y)); s.a *= step(abs(q.x - .5), .5) * step(abs(q.y - .5), .5); float l = dot(s.rgb, vec3(.3, .59, .11)), b2 = fxLit(l * .6 + h.x * .5 + h.y * .4, 1.);
      vec3 ink = mix(vec3(smoothstep(.12, .70, l) * .74), s.rgb * .86, min(stampColor, 1.)); c = mix(c, fxDodge(ink, (F * .62 + .22 * b2 * close) * (stampColor > 1.5 ? .22 : 1.)), s.a); }
    #endif
    return c;
  }`;

// Which part of a card is foil: 1 the picture, 2 picture and border, 3 all but the picture, 4 everything inside the edge (see ../foil.js).
// corner: the evolution badge cut out of the picture (z: 1 top left, 2 bottom left), or how far its left corners are rounded (z: 3).
export const AREA = `
  #ifdef GEM
  uniform vec4 gem, gem2;
  #endif
  uniform float kind, strip; uniform vec4 area, edge, corner, maskAt; uniform sampler2D mask;
  float within(vec2 p, vec4 b, float s){ vec2 a = smoothstep(b.xy - s, b.xy + s, p), c = 1. - smoothstep(b.zw - s, b.zw + s, p); return a.x * a.y * c.x * c.y; }
  float foilAt(vec2 p){
    float s = .004, pic = within(p, area, s), inner = within(p, edge, s), plain = pic; // plain: on reverse holos the badge isn't foil either
    if (kind > 2.5 && corner.z > .5 && corner.z < 2.5) { vec2 b = corner.z < 1.5 ? vec2(area.y, corner.y) : vec2(corner.y, area.w + .035); plain = max(plain, within(p, vec4(edge.x, b.x, corner.x, b.y), s)); }
    if (corner.z > 2.5) { vec2 q = vec2(area.x + corner.x - p.x, max(area.y + corner.y - p.y, p.y - area.w + corner.y)) / corner.xy; if (q.x > 0. && q.y > 0.) pic *= fxDown(1.03, .97, length(q)); }
    else if (corner.z > 1.5) pic *= 1. - step(p.x, corner.x) * step(corner.y, p.y);
    else if (corner.z > .5) pic *= (1. - step(p.x, corner.x) * step(p.y, corner.y)) * (1. - step(p.x, .635) * step(p.y, strip));
    float m = kind < .5 ? 0. : kind < 1.5 ? pic : kind < 2.5 ? max(pic, edge.z > .999 ? 0. : 1. - inner) : kind < 3.5 ? inner * (1. - plain) : edge.z > .999 ? 1. : inner;
    #ifdef GEM // Prism Star: the rule under the picture is foil too, and a diamond behind the text, but not the star in it, nor the bar with weakness and retreat
    vec2 g = abs(p - gem2.xy) / gem2.zw, t = g * vec2(1.96, 1.52); float star = min(min(t.x + t.y * 3.1, t.y + t.x * 3.1), 1.45 * (max(t.x, t.y) + 2.3 * abs(t.x - t.y)));
    m = max(m, within(p, gem, s)); m = max(m, fxDown(1.01, .98, g.x + g.y) * smoothstep(.98, 1.04, star) * (1. - within(p, vec4(0., gem2.y + gem2.w * .53, 1., gem2.y + gem2.w * .68), s)));
    #endif
    // The subject, from the card's outline (see maskOf). masked: 0 none, 1 it isn't foil, up to 1.5 when some of the pattern shows through the white under it, 2 only it is foil.
    if (masked > .5) { vec2 q = (p - maskAt.xy) / (maskAt.zw - maskAt.xy); float low = maskAt.x < .001 && maskAt.w > .56 && maskAt.w < .9 ? 1.25 : 1.; if (min(q.x, q.y) > 0. && q.x < 1. && q.y < low) { float k = smoothstep(.28, .72, texture2D(mask, vec2(q.x, min(q.y, .99))).r) * (low > 1. ? 1. - smoothstep(.95, 1.25, q.y) : 1.); m *= masked < 1.995 ? 1. - k * (2. - masked) : k; } }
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
  const a = c.area, b = a.badge, f = foilFx(c), none = [0, 0, 0, 0];
  return { kind: { none: 0, window: 1, frame: 2, reverse: 3, full: 4 }[a.kind], area: a.box, edge: a.edge, corner: b ? [b.x, b.y, b.at === 'top' ? 1 : 2, 0] : a.round ? [...a.round, 3, 0] : none, strip: b?.strip ?? 0, masked: 0, maskAt: a.at ?? [0, 0, 1, 1],
    fx: f.n, fxa: f.a, gild: f.gild, mark: f.mark ?? none, stampBox: f.stamp?.box ?? none, stampColor: f.stamp?.color ?? 0, stampUrl: f.stamp?.url ?? null, ...(a.gem && { gem: a.gem.slice(0, 4), gem2: a.gem.slice(4) }), defines: { FX: f.n, ...((f.stamp || f.mark || f.gild) && { FXMORE: 1 }), ...(a.gem && { GEM: 1 }) } };
}

// ── one card on a canvas of its own ── For the opened card, over its picture. null without WebGL: then the foil made with CSS stays.
export function foilView() {
  const canvas = document.createElement('canvas'), o = { alpha: true, antialias: false, powerPreference: 'low-power' }, two = canvas.getContext('webgl2', o), gl = two ?? canvas.getContext('webgl', o);
  if (!gl) return null;
  const VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }', FRAGMENT = `precision highp float; varying vec2 vUv; uniform sampler2D map; uniform vec2 size, at;${FOILFX}${AREA}${GLOSS}
    void main(){ vec2 q = vec2(vUv.x, 1. - vUv.y), p = q * size, e = abs(p - size * .5) - size * .5 + size.x * .046; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - size.x * .046, a = clamp(.5 - d, 0., 1.);
      vec3 c = gloss(foiled(texture2D(map, vUv).rgb, p, size, at, foilAt(q)), p, size, at); gl_FragColor = vec4(c * a, a); }`;
  const programs = new Map(); let now = null; // one for each pattern that was asked for
  function use(defines) {
    const head = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join('');
    if (!programs.has(head)) {
      const prog = gl.createProgram(), [, frag] = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]].map(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); return s; });
      gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); const ok = gl.getProgramParameter(prog, gl.LINK_STATUS); if (!ok && !gl.isContextLost()) console.warn('Foil:', gl.getShaderInfoLog(frag) || gl.getProgramInfoLog(prog));
      programs.set(head, ok ? { prog, at: new Map() } : null); if (ok) { gl.useProgram(prog); ['map', 'signs', 'stamp', 'mask'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(prog, k), i)); }
    }
    now = programs.get(head); if (now) gl.useProgram(now.prog); return !!now;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const place = k => { if (!now.at.has(k)) now.at.set(k, gl.getUniformLocation(now.prog, k)); return now.at.get(k); }, put = (k, v) => Array.isArray(v) ? gl[`uniform${v.length}fv`](place(k), v) : gl.uniform1f(place(k), v);
  const texture = unit => { const t = gl.createTexture(); return image => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const mips = !!image && (!!two || image.width === 1024); if (mips) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); }; };
  const map = texture(0), signs = texture(1), stamp = texture(2), outline = gl.createTexture(); signs(signSheet()); stamp(null);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, outline); for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1));
  return {
    canvas,
    // image and logo have to be loaded with crossOrigin; logo is the picture at foilUniforms(card).stampUrl, or nothing. mask is what maskOf(card) finds.
    set(card, image, logo, mask) { const { stampUrl, defines, ...u } = foilUniforms(card); if (!use(defines)) return false; map(image); stamp(logo ?? null); if (!logo) u.stampBox = [0, 0, 0, 0]; if (mask) { u.masked = maskedAs(card); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, outline); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, mask.w, mask.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, mask.data); } for (const k in u) put(k, u[k]); return true; },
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
  const { stampUrl } = foilUniforms(card), later = maskOf(card), logo = stampUrl ? await picture(stampUrl) : null, small = await picture(card.img); let mask = await Promise.race([later, new Promise(r => setTimeout(r, 200))]); if (!mine() || !small) return false;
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
