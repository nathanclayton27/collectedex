// Which part of a card is foil: one clear example of every kind and era, and the pockets of the hand-checked binders.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { LAYOUTS, foilClip, foilOf } from '../web/foil.js';
import { inked } from '../web/pictures.js';

test('a reverse holo since Scarlet & Violet has small print of its own, drawn on its large picture under any stamp', () => {
  const of = (d, set, how, sp = ['x']) => foilOf({ id: `1-${how}`, name: 'X 1', set, d, type: 'Common', variant: how === 'r' ? 'Reverse Holo' : 'Normal', sp }); assert.deepEqual([of(202306, 'Paldea Evolved', 'r').ink, of(202306, 'Paldea Evolved', 'r', []).ink, of(202306, 'Paldea Evolved', 'n').ink, of(202209, 'Lost Origin', 'r').ink], ['m', 't', undefined, undefined]);
  assert.deepEqual([inked('', { ink: 'm' }), inked('play,r,.9,.4,.2', { ink: 't' }), inked('play,r,.9,.4,.2', {}), inked(undefined, undefined)], ['print,m', 'print,t;play,r,.9,.4,.2', 'play,r,.9,.4,.2', '']);
});

const kind = card => foilOf(card).kind;
// A catalogue pocket: "name|set|yyyymm|rarity|printing|variant". sp is empty on Trainers and Energy.
const pocket = (text, more) => { const [name, set, d, type, code, variant = ''] = text.split('|'); return { id: `1${code && `-${code}`}`, name, set, d: +d, type, variant, sp: [1], ...more }; };
const trainer = { sp: [] };

test('no foil', () => {
  for (const c of [pocket('Chansey 31|Base Set|199901|Common|1|1st Edition'), pocket('Geodude 60|Dragon|200311|Common|n|Normal'), pocket('Lycanroc 87|Forbidden Light|201805|Holo Rare|n|Non-holo'),
    pocket('Umbreon V 94|Evolving Skies|202108|Ultra Rare|n|Non-holo'), pocket('Fire Energy 98|Base Set|199901|Common|n', trainer)]) {
    assert.equal(kind(c), 'none', c.name);
    assert.equal(foilClip(foilOf(c)), 'inset(100%)');
  }
});

test('ordinary holos: the picture, wherever that era had it', () => {
  const eras = {
    wotc: ['Charizard 4|Base Set|199901|Holo Rare|h', 'Shining Charizard 107|Neo Destiny|200202|Secret Rare|1h|1st Edition', 'Gengar 11|Legendary Collection|200205|Holo Rare|h|Holo'],
    ecard: ['Scizor H21|Aquapolis|200301|Holo Rare|h', 'Umbreon H30|Skyridge|200305|Holo Rare|h'],
    ex: ['Salamence 10|Dragon|200311|Holo Rare|h|Holo', 'Azumarill 114|Delta Species|200510|Secret Rare|h'],
    dp: ['Charizard 3|Secret Wonders|200711|Holo Rare|h|Holo', 'Pikachu 112|Rising Rivals|200905|Secret Rare|h'],
    hgss: ['Azumarill 2|HeartGold SoulSilver|201002|Holo Rare|h|Holo'],
    bw: ['Rayquaza 85|Dragons Exalted|201208|Holo Rare|h|Holo', 'Metagross 49|Ancient Origins|201508|Rare|h|Holo (deck exclusive)'],
    evolutions: ['Charizard 11|Evolutions|201611|Holo Rare|h|Holo'],
    classic: ['Charizard CLC 3|Trading Card Game Classic|202311|Classic Collection|h'],
    sm: ['Gyarados 33|Unbroken Bonds|201905|Holo Rare|h|Holo', 'Shining Mew 40|Shining Legends|201710|Shiny Holo Rare|h', 'Scyther SV1|Hidden Fates: Shiny Vault|201908|Shiny Holo Rare|h'],
    swsh: ['Luxray 33|Shining Fates|202102|Holo Rare|h|Holo', 'Pikachu SWSH153|Sword & Shield Promos|202110|Promo|h'],
  };
  for (const [era, cards] of Object.entries(eras)) for (const c of cards) {
    const foil = foilOf(pocket(c));
    assert.equal(foil.kind, 'window', c);
    assert.deepEqual(foil.box.map(x => +(x * 100).toFixed(1)), LAYOUTS[era].p, c);
  }
});

test('the picture sits lower on Trainers and is taller on Special Energy', () => {
  const [pokemon, supporter, energy] = [['Lapras 31', { sp: [131] }], ['Lillie 122', trainer], ['Rainbow Energy 137', trainer]].map(([name, more]) => foilOf(pocket(`${name}|Unified Minds|201908|Uncommon|r|Reverse Holo`, more)).box);
  assert.ok(supporter[1] > pokemon[1] && supporter[3] > pokemon[3]);
  assert.ok(energy[3] > supporter[3]);
  assert.deepEqual(foilOf(pocket('Energy Switch 129|SM Base Set|201702|Uncommon|r|Reverse Holo', trainer)).box, foilOf(pocket('Nest Ball 123|SM Base Set|201702|Uncommon|r|Reverse Holo', trainer)).box);
});

test('Prism Star cards: a smaller picture above their rule, in every cut', () => {
  const cut = { 'Lost Thunder|201811': 'smhalf', 'Celestial Storm|201808': 'smclose', 'Team Up|201902': 'smmid' }, at = { img: 'https://assets.tcgdex.net/en/sm/x/1' };
  for (const [set, key] of Object.entries(cut)) for (const [name, part, more] of [['Celebi Prism Star 19', 'p', { sp: [251] }], ['Lysandre Prism Star 110', 't', trainer], ['Beast Energy Prism Star 117', 's', trainer]]) {
    const { kind, box, badge } = foilOf(pocket(`${name}|${set}|Prism Rare|h`, { ...at, ...more, stage: 'Stage 1' })), [l, t, r, b] = LAYOUTS[key][part].map(x => x / 100);
    assert.equal(kind, 'window'); assert.equal(badge, undefined);
    assert.ok(box[0] > l && box[1] > t && box[2] < r && box[3] < b, `${name}, ${set}: ${box}`);
  }
  // Measured on Latias of Celestial Storm and Celebi of Lost Thunder.
  const near = (set, want) => foilOf(pocket(`Latias Prism Star 107|${set}|Prism Rare|h`, at)).box.forEach((x, i) => assert.ok(Math.abs(x - want[i]) < 0.01, `${set}: ${x}`));
  near('Celestial Storm|201808', [0.092, 0.107, 0.905, 0.435]); near('Lost Thunder|201811', [0.104, 0.119, 0.893, 0.438]);
});

test('pictures of one time that are cut differently', () => {
  const at = (text, img, more) => foilOf(pocket(text, { img, ...more })), dex = 'https://assets.tcgdex.net/en/sm/x/1', io = 'https://images.pokemontcg.io/x/1.png';
  assert.deepEqual(at('Pinsir 4|Lost Thunder|201811|Uncommon|r|Reverse Holo', dex).box, LAYOUTS.smhalf.p.map(x => +(x / 100).toFixed(4)));
  assert.deepEqual(at('Pinsir 4|Lost Thunder|201811|Uncommon|r|Reverse Holo', io).box, LAYOUTS.sm.p.map(x => +(x / 100).toFixed(4)));
  const energy = at('Grass Energy|Deck Exclusives|201700|Common|r|Wave holo', 'https://images.pokemontcg.io/sm1/164.png', trainer);
  assert.deepEqual([energy.kind, energy.edge], ['full', LAYOUTS.smclose.e.map(x => +(x / 100).toFixed(4))]);
  assert.deepEqual(at('Eevee 101A|Alternate Art Promos|201811|Promo|h', 'https://images.pokemontcg.io/sm1/101a.png').box, LAYOUTS.sm.p.map(x => +(x / 100).toFixed(4)));
  for (const [no, key] of [['SM29', 'smmid'], ['SM139', 'smmid'], ['SM140', 'sm'], ['SM215', 'sm']]) assert.deepEqual(at(`Pikachu ${no}|SM Promos|201811|Promo|h`, `https://assets.tcgdex.net/en/sm/smp/${no}`).box, LAYOUTS[key].p.map(x => +(x / 100).toFixed(4)), no);
  assert.deepEqual(at('Pikachu RC7|Legendary Treasures: Radiant Collection|201311|Uncommon|h', dex).edge, [0, 0, 1, 1]); // the yellow border has the flakes too
});

test('reverse holos: everything but the picture, with or without the border', () => {
  const border = text => foilOf(pocket(text)).edge.join() === '0,0,1,1';
  for (const [c, foilBorder] of [['Onix 84|Legendary Collection|200205|Common|r|Reverse Holo', true], ['Clefairy 101|Expedition|200209|Common|r|Reverse Holo', false], ['Umbreon 41|Aquapolis|200301|Rare|r|Reverse Holo', false], ['Hitmonchan 2|Best of Promos|200212|Promo|r', false], ['Skitty 44|Ruby and Sapphire|200306|Common|r|Reverse Holo', true],
    ['Entei 34|Wizards Black Star Promos|200105|Promo|r', false], ['Grimer 75|Platinum|200902|Common|r|Reverse Holo', false], ['Bagon SH10|Arceus|200911|Shiny Holo Rare|r', false], ['Rotom 20|Undaunted|201008|Rare|r|Reverse Holo', false],
    ['Amoonguss 10|Noble Victories|201111|Uncommon|r|Reverse Holo', false], ['Gyarados 33|Burning Shadows|201708|Holo Rare|r|Reverse Holo', false], ['Luxray 33|Shining Fates|202102|Holo Rare|r|Reverse Holo', false],
    ['Pikachu 18|Paldean Fates|202401|Common|r|Reverse Holo', false], ['Tropius 1|Pitch Black|202607|Common|r|Reverse Holo', false]]) {
    assert.equal(kind(pocket(c)), 'reverse', c);
    assert.equal(border(c), foilBorder, c);
  }
  // TCGplayer lists these as Holofoil
  assert.equal(kind(pocket('Larvitar 47|Prismatic Evolutions|202501|Common|h|Master Ball pattern')), 'reverse');
  assert.equal(kind(pocket('Fennel 82|Black Bolt|202507|Uncommon|h|Poké Ball pattern', trainer)), 'reverse');
});

test('the reverse holo Double Colorless Energy of Evolutions: the picture is foil, down behind the text, the bar above it is flat', () => {
  const of = (set, variant, d = 201611) => foilOf({ id: '1-r', name: 'Double Colorless Energy 90', set, d, type: 'Uncommon', variant, sp: [] }), at = of('Evolutions', 'Reverse Holo'); assert.equal(at.kind, 'window'); assert.equal(at.how, 'r'); assert.ok(at.box[1] > .15 && at.box[3] > .96, JSON.stringify(at.box)); assert.deepEqual(of('Evolutions', 'Oceania Championships · Reverse Holo').box, at.box);
  assert.equal(of('Fates Collide', 'Reverse Holo', 201605).kind, 'reverse', 'everywhere else it is the field with the text'); assert.equal(foilOf({ id: '1-r', name: 'Potion 83', set: 'Evolutions', d: 201611, type: 'Common', variant: 'Reverse Holo', sp: [] }).kind, 'reverse');
});
test('from Hidden Legends to Power Keepers, reverse holos have their foil in the picture', () => {
  for (const c of ['Claydol 31|Hidden Legends|200406|Uncommon|r|Reverse Holo', 'Wooper 81|Team Rocket Returns|200411|Common|r|Reverse Holo', 'Primeape δ 50|Holon Phantoms|200605|Uncommon|r|Reverse Holo', 'Raichu 12|Power Keepers|200702|Holo Rare|r|Reverse Holo']) assert.equal(kind(pocket(c)), 'window', c);
});

test('the picture and the border', () => {
  for (const c of ['Magmar ex 100|Ruby and Sapphire|200306|Ultra Rare|h', 'Ludicolo δ 6|Crystal Guardians|200608|Holo Rare|r|Reverse Holo', 'Metagross δ 11|Delta Species|200510|Holo Rare|h|Holo', 'Electivire LV.X 121|Mysterious Treasures|200708|Ultra Rare|h',
    'Absol 91|Triumphant|201011|Ultra Rare|h', 'Lugia SL7|Call of Legends|201102|Shiny Holo Rare|h', 'Master Ball 94|Plasma Blast|201308|Rare Ace|h', 'Metagross 63|Journey Together|202503|Rare|h|Holo', 'Exeggcute 1|30th Celebration|202609|Common|h']) assert.equal(kind(pocket(c)), 'frame', c);
});

test('foil all over', () => {
  for (const c of ['Lugia EX 102|Legendary Treasures|201311|Ultra Rare|h', 'M Venusaur EX 2|XY Base Set|201402|Ultra Rare|h', 'Ninetales BREAK 16|Evolutions|201611|Rare BREAK|h',
    'Charizard GX 9|Burning Shadows|201708|Ultra Rare|h', 'Charizard VMAX 20|Darkness Ablaze|202008|Ultra Rare|h', 'Flareon V SWSH149|Sword & Shield Promos|202109|Promo|h', 'Lugia ex 82|Prismatic Evolutions|202501|Double Rare|h',
    'Mew ex 205|151|202309|Hyper Rare|h', 'Zekrom 114|Black and White|201104|Ultra Rare|h']) {
    assert.deepEqual([kind(pocket(c)), foilOf(pocket(c)).edge], ['full', [0, 0, 1, 1]], c);
  }
  // Cosmic Eclipse's Pokémon with their Trainers: foil up to the yellow border, which is flat (photo of Pikachu 241).
  assert.deepEqual([kind(pocket('Mimikyu 245|Cosmic Eclipse|201911|Secret Rare|h')), foilOf(pocket('Mimikyu 245|Cosmic Eclipse|201911|Secret Rare|h')).edge[0] > .02], ['full', true]);
  // Basic Energy since Sword & Shield shines only in its picture; those of Shrouded Fable find their parts by themselves (foilart.js, chains).
  const sve = (variant, how = 'h') => foilOf({ ...pocket(`Basic Grass Energy 1|Scarlet & Violet Energies|202303|Common|${how}|${variant}`, trainer), no: '1' }); for (const v of ['Cosmos holo', 'Play! Pokémon stamp · Cosmos holo']) assert.deepEqual([sve(v).kind, sve(v).subject, sve(v).box[1]], ['window', 'plain', .136], v); assert.equal(sve('Shrouded Fable · Reverse Holo', 'r').kind, 'full');
  // The Lightning Energy of the Prize Packs is filed as Promo, its seven sisters as Common: all eight alike.
  const pack = type => foilOf({ ...pocket(`Lightning Energy|Prize Pack Series Cards|202402|${type}|h|Play! Pokémon stamp · Cosmos holo`, trainer), no: '' }); assert.equal(pack('Common').kind, 'window'); assert.deepEqual(pack('Promo'), pack('Common'));
  // photo of Voltaic Lightning Energy 84, reverse: only the field with the text
  assert.deepEqual([['Voltaic Lightning Energy 84|Pitch Black|202607|Uncommon|r', 1], ['Jet Energy 190|Paldea Evolved|202306|Uncommon|r', 1], ['Jet Energy 190|Paldea Evolved|202306|Uncommon|n', undefined], ['Misty’s Vitality 80|Pitch Black|202607|Uncommon|r', undefined]].map(([p, low]) => [foilOf(pocket(p, trainer)).low, low]).filter(([a, b]) => a !== b), []);
  { const f = foilOf(pocket('Darkness Energy 158|Crown Zenith|202301|Ultra Rare|h', trainer)); assert.deepEqual([f.kind, f.subject, f.box[1]], ['window', 'plain', .068]); }
  // A reverse holo Energy from the years when the border was foil too.
  for (const c of ['Fire Energy 108|Ruby and Sapphire|200306|Common|r|Reverse Holo']) assert.deepEqual([kind(pocket(c, trainer)), foilOf(pocket(c, trainer)).edge], ['full', [0, 0, 1, 1]], c);
  // These stop at a plain border: yellow, or gray on Illustration Rares.
  for (const c of [pocket('Bulbasaur 166|151|202309|Illustration Rare|h'), pocket('Radiant Greninja 46|Astral Radiance|202205|Radiant Rare|h'), pocket('Jirachi RC13|Generations: Radiant Collection|201602|Uncommon|h'), pocket('Water Energy 107|Black and White|201104|Common|r|Reverse Holo', trainer),
    pocket('Water Energy 103|Emerald|200505|Holo Rare|h|Holo', trainer), pocket('Water Energy 165|Expedition|200209|Common|r|Reverse Holo', trainer), pocket('Rayquaza Star 107|Deoxys|200502|Ultra Rare|'), pocket('Metagross ★ 113|Delta Species|200510|Gold Star|h'), pocket('Charizard 146|Skyridge|200305|Secret Rare|h|Holo')]) {
    assert.equal(kind(c), 'full', c.name);
    assert.ok(foilOf(c).edge[0] > 0.01, c.name);
  }
  assert.equal(kind(pocket('Charizard 146|Skyridge|200305|Secret Rare|r|Reverse Holo')), 'reverse');
});

test('the Pokémon itself: not foil on most cards, on some nothing else is', () => {
  const who = (text, more) => foilOf(pocket(text, more)).subject, art = { tags: ['full-art'] };
  for (const c of ['Charizard 4|Base Set|199901|Holo Rare|h', 'Shining Gyarados 65|Neo Revelation|200109|Secret Rare|h', 'Charizard 146|Skyridge|200305|Secret Rare|h|Holo', 'Rayquaza Star 107|Deoxys|200502|Ultra Rare|', 'Rayquaza 22|Deoxys|200502|Rare|r|Reverse Holo',
    'Electivire LV.X 121|Mysterious Treasures|200708|Ultra Rare|h', 'Absol 91|Triumphant|201011|Ultra Rare|h', 'Rayquaza 11|Dragon Vault|201210|Holo Rare|h', 'Uxie 43|Ultra Prism|201802|Holo Rare|h|Holo', 'Beedrill 3|Chilling Reign|202106|Holo Rare|h|Holo', 'Bulbasaur 166|151|202309|Illustration Rare|h', 'Absol ex 214|Obsidian Flames|202308|Ultra Rare|h', 'Mega Absol ex 180|Mega Evolution|202509|Special Illustration Rare|h',
    // The usual ones of EX, GX, V and ex, on the whole card.
    'Leafeon EX 10|Generations|201602|Ultra Rare|h', 'Espeon GX 61|SM Base Set|201702|Ultra Rare|h', 'Pikachu V 43|Vivid Voltage|202011|Ultra Rare|h', 'Charizard VSTAR 18|Brilliant Stars|202202|Ultra Rare|h', 'Leafeon VSTAR SWSH195|Sword & Shield Promos|202201|Promo|h', 'Walking Wake ex 50|Temporal Forces|202403|Double Rare|h', 'Raichu BREAK 50|BREAKthrough|201511|Rare BREAK|h']) assert.equal(who(c), 'plain', c);
  for (const c of ['Shining Charizard 107|Neo Destiny|200202|Secret Rare|1h|1st Edition', 'Shining Mew 40|Shining Legends|201710|Shiny Holo Rare|h', 'Radiant Greninja 46|Astral Radiance|202205|Radiant Rare|h', 'Charizard Star δ 100|Dragon Frontiers|200611|Ultra Rare|h', 'Charizard δ 4|Crystal Guardians|200608|Holo Rare|h|Holo']) assert.equal(who(c), 'foil', c);
  // δ on reverse holos: all of them, but in Holon Phantoms only the holo rares.
  assert.deepEqual(['Mewtwo δ 12|Delta Species|200510|Holo Rare|r', 'Pidgeot δ 9|Delta Species|200510|Rare|r', 'Aerodactyl δ 35|Holon Phantoms|200605|Uncommon|r', 'Charmander δ 49|Crystal Guardians|200608|Common|r', 'Ivysaur 34|Crystal Guardians|200608|Uncommon|r', 'Wooper δ 71|Dragon Frontiers|200611|Common|r'].map(c => who(c)), ['foil', 'foil', 'plain', 'foil', 'plain', 'foil']);
  // Foil all over, or nobody has shown a photo.
  for (const [c, more] of [['Onix 84|Legendary Collection|200205|Common|r|Reverse Holo'], ['Pikachu VMAX 44|Vivid Voltage|202011|Ultra Rare|h'], ['Umbreon EX 119|Fates Collide|201605|Ultra Rare|h', art], ['Charizard VSTAR 174|Brilliant Stars|202202|Rainbow Rare|h']]) assert.equal(who(c, more), undefined, c);
  assert.equal(who('Boss’s Orders 58|Shining Fates|202102|Holo Rare|h|Holo', trainer), 'plain'); assert.equal(who('Radiant Eevee SWSH230|Sword & Shield Promos|202206|Promo|h'), 'foil'); // photos
  // The outline belongs to the picture, or to the whole card, or to its upper half if the text has a field of its own.
  for (const [c, low] of [['Leafeon EX 10|Generations|201602|Ultra Rare|h', .53], ['Walking Wake ex 50|Temporal Forces|202403|Double Rare|h', .495], ['Pikachu V 43|Vivid Voltage|202011|Ultra Rare|h', .57]]) assert.deepEqual(foilOf(pocket(c)).at, [0, low > .56 ? .07 : .06, 1, low]);
  assert.deepEqual(foilOf(pocket('Charizard 4|Base Set|199901|Holo Rare|h')).at, foilOf(pocket('Charizard 4|Base Set|199901|Holo Rare|h')).box); assert.deepEqual(foilOf(pocket('Raichu BREAK 50|BREAKthrough|201511|Rare BREAK|h')).at, [0, 0, 1, 1]);
  // Prism Star: the rule under the picture and the diamond behind the text are foil too.
  const { gem, box } = foilOf(pocket('Celebi Prism Star 19|Lost Thunder|201811|Prism Rare|h', { img: 'https://assets.tcgdex.net/en/sm/sm8/19' })); assert.ok(gem[1] >= box[3] - 0.01 && gem[3] < gem[5] - gem[7] + 0.02 && Math.abs(gem[4] - 0.5) < 0.01);
});

test('names that only look like foil cards', () => {
  assert.equal(kind(pocket('Unown V|Unseen Forces|200508|Holo Rare|h')), 'window');
  assert.equal(kind(pocket('Legend Box 75|Unleashed|201005|Uncommon|r|Reverse Holo', trainer)), 'reverse');
  assert.equal(kind(pocket('V Guard Energy 169|Silver Tempest|202211|Uncommon|r|Reverse Holo', trainer)), 'reverse');
  assert.equal(kind(pocket('Metal Energy 94|Ruby and Sapphire|200306|Rare|r|Reverse Holo', trainer)), 'reverse'); // a Special Energy, with a text
});

test('hand-checked binders', { skip: !fs.existsSync(new URL('../data/binders.json', import.meta.url)) }, () => {
  const binder = Object.fromEntries(['rayquaza', 'charmander', 'lugia', 'bulbasaur', 'ditto', 'deoxys'].flatMap(b => JSON.parse(fs.readFileSync(new URL(`../data/binders/${b}.json`, import.meta.url), 'utf8')).cards.map(c => [c.id, c])));
  const want = {
    'rq-ex3-97': 'frame', 'rq-ex8-22': 'none', 'rq-ex8-107': 'full', 'rq-swsh7-111': 'full', 'rq-swsh7-194': 'full', 'ch-base1-4': 'window', 'ch-base1-46': 'none', 'ch-ecard3-146-reverse-holo': 'reverse', 'ch-sv3-228': 'full',
    'ch-swsh12pt5-20': 'full', 'ch-sma-sv49': 'full', 'lg-hgss1-113': 'full', 'lg-neo1-9-1st-edition': 'window', 'lg-bw8-108': 'full', 'b-ecard1-94-reverse-holo': 'reverse', 'b-ecard1-94-normal': 'none', 'b-jp-sv2a-166': 'full', 'd-sm8-154': 'window',
  };
  for (const [id, expected] of Object.entries(want)) assert.equal(kind(binder[id]), expected, `${id} ${binder[id]?.name}`);
});

test('exceptions from site/foil.json', () => {
  const card = pocket('Kingdra 85|Primal Clash|201502|Holo Rare|r|Reverse Holo');
  assert.equal(kind({ ...card, set: 'Steam Siege', d: 201608, foil: 'inner', id: '1-h', variant: 'Holo' }), 'full');
  // With an Ancient Trait only the picture of a holo is foil, down to where it fades out behind the attacks, and its corner behind the HP (scans of Gyarados XY60, Sableye XY92 and three more).
  for (const [set, no] of [['Primal Clash', '85/160'], ['XY Promos', 'XY60'], ['XY Promos', 'XY92']]) { const h = foilOf({ ...card, set, no, foil: 'inner', id: '1-h', variant: 'Holo' }); assert.equal(h.kind, 'window', no); assert.ok(h.box[1] > .15 && h.box[3] < .76 && h.gem[0] > .6 && h.gem[3] < .12, no); }
  assert.equal(kind({ ...card, set: 'XY Promos', no: 'XY110', foil: 'inner', id: '1-h', variant: 'Holo' }), 'full');
  // With an Ancient Trait the reverse holo has foil around the picture only: the name's bar and the bottom quarter (Bulbapedia, Holofoil).
  const trait = foilOf({ ...card, foil: 'inner' }); assert.equal(trait.kind, 'reverse'); assert.ok(trait.box[1] < .13 && trait.box[3] > .7 && trait.trait);
  assert.equal(kind({ ...card, foil: 'inner', id: '1-n', variant: 'Non-holo' }), 'none');
  assert.equal(kind({ ...card, foil: 'n' }), 'none');
  assert.deepEqual(foilOf({ ...card, foil: 'window 5 10 95 70' }).box, [0.05, 0.1, 0.95, 0.7]);
  for (const [id, value] of Object.entries(JSON.parse(fs.readFileSync(new URL('../site/foil.json', import.meta.url), 'utf8')))) {
    assert.match(id, /^\d+$|^[a-z]+-/, id);
    for (const word of value.split(' ')) assert.ok(/^([nhr]|window|frame|reverse|full|inner|\d+(\.\d+)?)$/.test(word) || LAYOUTS[word], `${id}: ${value}`);
    assert.ok([0, 4].includes(value.split(' ').filter(x => x >= 0).length), `${id}: ${value}`);
  }
});

test('clip-paths', () => {
  const clip = (text, more) => foilClip(foilOf(pocket(text, more)));
  assert.equal(clip('Charizard 4|Base Set|199901|Holo Rare|h'), 'polygon(10.9% 11.8%,89.3% 11.8%,89.3% 51.2%,10.9% 51.2%,10.9% 11.8%)');
  assert.match(clip('Onix 84|Legendary Collection|200205|Common|r|Reverse Holo'), /^polygon\(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,10.9% 11.8%,/);
  // The small evolution picture is cut out of the corner, once the card's stage is known.
  const card = 'Luxray 33|Shining Fates|202102|Holo Rare|h|Holo';
  assert.ok(clip(card, { stage: 'Stage 2' }).split(',').length > clip(card, { stage: 'Basic' }).split(',').length);
  // From 2010 to 2011 that picture is above the big one, and only the line next to it covers its top.
  const [l, t, r, b] = LAYOUTS.hgss.p, line = LAYOUTS.hgss.b.at(-1);
  assert.equal(clip('Arcanine 1|HeartGold SoulSilver|201002|Holo Rare|h|Holo', { stage: 'Stage 1' }), `polygon(${l}% ${line}%,62% ${line}%,65% ${t}%,${r}% ${t}%,${r}% ${b}%,${l}% ${b}%,${l}% ${line}%)`);
});

test('what photos of cards from 2007 to 2013 show', () => {
  const part = list => list.map(x => +(x / 100).toFixed(4)), of = (text, o) => foilOf(pocket(text, o));
  const legend = of('Lugia LEGEND 113|HeartGold SoulSilver|201002|Ultra Rare|h'); // a flat golden border
  assert.deepEqual([legend.kind, legend.edge, legend.subject], ['full', [...part(LAYOUTS.hgss.e).slice(0, 2), 1, part(LAYOUTS.hgss.e)[3]], 'plain']);
  assert.equal(of('Charizard 136|Plasma Storm|201302|Secret Rare|h').kind, 'full'); // shiny, with a gold border
  assert.equal(of('Rayquaza 128|Dragons Exalted|201208|Secret Rare|h').kind, 'window');
  assert.ok(of('Infernape LV.X 121|Diamond & Pearl|200705|Ultra Rare|h').gem); // the rule at its foot is foil
  assert.equal(of('Infernape 5|Diamond & Pearl|200705|Holo Rare|h').gem, undefined);
  assert.ok(of('Scyther 46|Majestic Dawn|200805|Uncommon|r|Reverse Holo').box[3] > of('Glaceon 5|Majestic Dawn|200805|Holo Rare|h').box[3]); // the bar under the picture is flat
  assert.equal(of('Victory Cup BW30|Black and White Promos|201109|Promo|h|Battle Road Spring 2012', { sp: [] }).kind, 'reverse');
});
