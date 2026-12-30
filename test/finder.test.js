// "Which one is yours?": what a card's questions may say, and that every version is found by its own true answers and by nothing else. The cards are real ones, with all their versions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { bothTrue, finderFiles, foilFacts, lookOf, odd, piecesOf, questionsFor, seenIn, stampOf } from '../build/finder.js';
import { foilUniforms } from '../web/app/foilfx.js';
import { alike, closest, everyone, facts, keep, litAt, next, real, unlabeled } from '../web/finderplan.js';
import { foilOf } from '../web/foil.js';

const json = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const sample = json('./finder.sample.json'), own = json('../site/finder.json'), hand = json('../site/stamps.json'), rooms = json('../site/foilrooms.json');
const known = { ...own, rooms, logos: new Map(Object.entries(sample.logos)) }, logos = new Map(Object.entries(sample.logos).flatMap(([at, sets]) => sets.map(s => [s, at])));
const plan = (list, more) => questionsFor(list, { differs: sample.differs, hand, logos, known: { ...known, ...more } });
const card = name => sample.cards.find(l => l[0].name === name), called = l => `${l[0].name} of ${l[0].set}`, nameAt = (l, c, i) => real(c, i) ? l.find(p => p.id === c.v[i]).variant : c.g[i - c.v.length].n.join(', ');
// What somebody is asked who holds version i and answers truly
const way = (c, i) => { let left = everyone(c), step, said = []; while (step = next(c, left)) { const a = step.a.find(x => x[1].includes(i)); if (!a) { assert.ok(!real(c, i), `no true answer for ${c.v[i]} to ${step.k}`); break; } said.push(a[0]); left = keep(left, step.q, a); } return { said, left }; };
const ways = name => { const l = card(name), { card: c } = plan(l); return Object.fromEntries(everyone(c).map(i => { const { said, left } = way(c, i); return [nameAt(l, c, i), real(c, i) && left.length > 1 ? [...said, alike(c, left)] : said]; })); };

test('the questions of a dozen cards, written down by hand', () => {
  assert.deepEqual(ways('Alakazam 1'), { Unlimited: ['No stamp', 'Yes, a dark one'], Shadowless: ['No stamp', 'No'], '1st Edition': ['“Edition 1”'] });
  assert.deepEqual(ways('Pikachu 58'), { Unlimited: ['No stamp', 'Yellow', 'Yes, a dark one'], Shadowless: ['No stamp', 'Yellow', 'No'], 'Shadowless · Red cheeks': ['No stamp', 'Red'], '1st Edition': ['“Edition 1”', 'Yellow'], '1st Edition · Red cheeks': ['“Edition 1”', 'Red'], 'E3 stamp': ['A gold E3', 'Yellow'], 'E3 stamp · Red cheeks': ['A gold E3', 'Red'], 'PokéTour 1999': ['“PokéTour 1999”'] });
  assert.deepEqual(ways('Flygon 5'), { Holo: ['Only in the picture'], 'Reverse Holo': ['Everywhere but the picture'], 'Non-holo (deck exclusive)': ['Nowhere'] });
  assert.deepEqual(ways('Eevee 74'), { Normal: ['No stamp', 'No large ball', 'White letters on black'], 'Reverse Holo': ['No stamp', 'No large ball', 'Black letters on white'], 'Poké Ball pattern': ['No stamp', 'One large Poké Ball with a plain top'], 'Master Ball pattern': ['No stamp', 'One large Master Ball with an M'], 'Pokémon Day 2025 · Reverse Cosmos holo': ['“Pokémon Day” and 2025'] });
  assert.deepEqual(ways('Servine 2'), { Normal: ['White letters on black'], 'Reverse Holo': ['Black letters on white', 'No, or not over the picture'], 'Poké Ball pattern': ['Black letters on white', 'Many Poké Balls'], 'Master Ball pattern': ['Black letters on white', 'Many Master Balls with an M'] });
  assert.deepEqual(ways('Erika\'s Oddish 1'), { '': ['Nothing large'], 'Poké Ball pattern': ['One large Poké Ball with a plain top'], 'Energy Symbol pattern': ['An Energy symbol'] });
  assert.deepEqual(ways('Camerupt 4'), { Holo: ['No stamp', 'Yes'], 'Reverse Holo': ['The Deoxys logo'], 'Non-holo (deck exclusive)': ['No stamp', 'No, or it’s only glossy'] });
  assert.deepEqual(ways('Bagon 50'), { Normal: ['No stamp', 'No, or it’s only glossy'], 'Reverse Holo': ['No stamp', 'Yes'], 'Black Star': ['A black star at the foot, nothing else'], 'Scrye Magazine': ['A black star at the foot and “SCRYE”'], 'InQuest Gamer': ['A black star at the foot and “InQuest Gamer”'], 'Gen Con 2004 promo': ['A black star at the foot and “GEN CON” with a palm tree'] });
  assert.deepEqual(ways('Tropical Beach BW28'), { '': ['Nothing like that'], 'Top 32': ['“Top Thirty-Two”'], 'Top 16': ['“Top Sixteen”'], Quarterfinalist: ['“Quarter-Finalist”'], Semifinalist: ['“Semi-Finalist”'], Finalist: ['“Finalist”'], Staff: ['“Staff”'] });
  assert.deepEqual(Object.values(ways('Cyclizar 164')), [['No stamp', 'White letters on black', 'Yes'], ['No stamp', 'Black letters on white'], ['No stamp', 'White letters on black', 'No, or it’s only glossy'], ['A small Darkrai']]);
  assert.deepEqual(Object.values(ways('Iron Moth 28')).map(x => x.at(-1)), ['No pattern, just level bands of rainbow that move up and down', 'Black letters on white', '“GameStop”', 'No, or it’s only glossy', 'Dots and round planets of all sizes, and now and then a spiral galaxy', '“EB Games”', 'The Paradox Rift logo']);
  // Cards that somebody once was shown the wrong way: the same name in the shop's list, but another stamp (Garchomp C, Klefki, Magcargo), and a reverse holo of 2004 with gold behind its words
  assert.deepEqual(ways('Garchomp C 60'), { Normal: ['No stamp', 'No, or it’s only glossy'], 'Reverse Holo': ['No stamp', 'Yes'], 'Championship promo · Reverse Holo': ['A large ball in the foil, nothing else'], 'Championship promo · Staff': ['A large ball in the foil and “STAFF”'] });
  assert.deepEqual(Object.values(ways('Klefki 66')).slice(2).flat(), ['1st', '2nd', '3rd', '4th'].map(x => `“Pokémon League” and “${x} Place”`)); assert.deepEqual(Object.values(ways('Magcargo 24')).slice(2).flat(), ['1st', '2nd', '3rd', '4th'].map(x => `“League Challenge” and “${x} Place”`));
  assert.deepEqual(ways('Metagross 11'), { Holo: ['Yes', 'Dots and round planets of all sizes, and now and then a spiral galaxy'], 'Reverse Holo': ['Yes', 'Little energy symbols of every type around the Pokémon'], 'Non-holo (deck exclusive)': ['No, or it’s only glossy'] });
});

// Photo of Professor Laventon 162, scan of Aurora Energy 186: on these reverse holos nothing shines above the picture or beside it. One with another foil among them, and it's the words that are true for both
test('reverse Trainers and Special Energy of Sword & Shield shine only below the picture', () => {
  const where = name => plan(card(name)).card.q.find(q => q.k === 'where').a.map(a => a[0]);
  for (const name of ['Great Ball 164', 'Aurora Energy 186', 'Twin Energy 174', 'Quick Ball 237', 'Friends in Sinnoh 131']) assert.deepEqual(where(name), ['Nowhere', 'Only below the picture'], name); assert.deepEqual(where('Bruno 121'), ['Nowhere', 'Only in the picture', 'Only below the picture']);
  assert.deepEqual(where('Coalossal 107'), ['Only in the picture', 'Everywhere but the picture'], 'a Pokémon of the same years');
  const l = card('Bruno 121'), r = l.find(p => p.variant === 'Reverse Holo'), { card: c } = plan([...l, { ...r, id: '1-r', pid: 1, variant: 'Europe Championships · Reverse Holo', stamp: 1 }], { where: { ...known.where, '1-r': 'not' } }); assert.deepEqual(c.q.find(q => q.k === 'where').a.map(a => [a[0], a[1].length]), [['Nowhere', 2], ['Only in the picture', 1], ['Everywhere but the picture', 2]]);
});

// Nothing of a Trainer or an Energy card has a shadow: what tells Base Set's prints of them apart is the last year before "Nintendo" in the small print (read on the scans of all 33)
test('Base Set: Pokémon are asked for the shadow, Trainers and Energy cards for the year in the small print', () => {
  const l = sample.cards.filter(l => l[0].set === 'Base Set'), mon = l.filter(l => l[0].sp?.length), rest = l.filter(l => !l[0].sp?.length); assert.ok(mon.length > 2 && rest.length > 3);
  for (const x of mon) { const k = plan(x).card.q.map(q => q.k); assert.ok(k.includes('shadow') && !k.includes('year'), called(x)); }
  for (const x of rest) {
    assert.deepEqual(ways(x[0].name), { Unlimited: ['No stamp', '98'], Shadowless: ['No stamp', '99'], '1st Edition': ['“Edition 1”'] }, called(x)); const { card: c } = plan(x), q = c.q.find(q => q.k === 'year'); assert.ok(!c.q.some(q => q.k === 'shadow'), called(x));
    for (const [, , at] of q.a) assert.ok(shown(at, [.28, .935, .5, .955]), `${called(x)}: the small print isn’t on the picture`); for (const [i, y] of [[0, '98'], [1, '99'], [2, '99']]) assert.deepEqual(facts(c, i).find(f => f[0] === 'Small print'), ['Small print', `${y} right before “Nintendo”`]); assert.ok(!facts(c, 0).some(f => f[0] === 'Shadow'));
  }
});
// A name isn't a kind of card: "Super Energy Removal" and "Booster Energy Capsule" are Trainers
test('where a stamp is depends on what the card is, not on what it’s called', () => {
  const at = (name, say) => plan(card(name)).card.q.find(q => q.k === 'stamp').a.find(a => a[0] === say)[2], first = '“Edition 1”', play = 'The Play! Pokémon logo';
  for (const name of ['Super Energy Removal 79', 'Clefairy Doll 70']) assert.ok(shown(at(name, first), [.17, .9, .24, .93]), `${name}: at the lower left`); for (const name of ['Double Colorless Energy 96', 'Water Energy 102']) assert.ok(shown(at(name, first), [.84, .07, .9, .11]), `${name}: at the upper right`); assert.ok(shown(at('Alakazam 1', first), [.04, .54, .11, .57]));
  assert.ok(shown(at('Ancient Booster Energy Capsule 159', play), [.8, .41, .97, .518]) && !shown(at('Ancient Booster Energy Capsule 159', play), [.8, .54, .97, .648]), 'as on other Trainers'); assert.ok(shown(at('Twin Energy 174', play), [.8, .54, .97, .648]), 'a real Energy card');
  assert.ok(shown(at('Pidgeot ex 164', play), [.02, .38, .19, .48]), 'its own scan has it at the left');
});
test('the League’s reverse holos of 2020 have its plate, the Professor Cups’ staff has the Program’s logo', () => {
  assert.deepEqual(Object.values(ways('Coalossal 107')).map(x => x[0]), ['No stamp', 'No stamp', '“Pokémon League”']); assert.deepEqual(ways('Twin Energy 174')['League promo · Reverse Holo'], ['“Pokémon League”']);
  const said = name => plan(card(name)).card.q.find(q => q.k === 'stamp').a.map(a => a[0]), logo = 'The Professor Program’s logo'; for (const name of ['Friends in Sinnoh 131', 'Rosa\'s Encouragement 84', 'Community Center 146']) assert.ok(said(name).filter(x => /“(STAFF|TOP|CHAMP|FINAL)/.test(x)).every(x => x.startsWith(logo + ' and ')), `${name}: ${said(name)}`);
  assert.deepEqual(said('Friends in Sinnoh 131').slice(2), [`${logo} and “STAFF”`, `${logo} and “CHAMPION” or “TOP 8”`]); assert.ok(said('Rosa\'s Encouragement 84').includes(`${logo} and “STAFF”`)); assert.ok(said('Community Center 146').includes(`${logo} and “CHAMPION” or “STAFF”`));
});
test('a set’s logo on a reverse holo is on its picture from end to end', () => {
  let n = 0; for (const l of sample.cards) for (const q of plan(l).card.q) if (q.k === 'stamp') for (const [say, [i], at] of q.a) { const p = l[i]; if (!p || p.stamp || !/-r$/.test(p.id) || !/^The .* logo$/.test(say)) continue; const { stampBox, stampUrl } = foilUniforms({ ...p, rarity: p.type ?? '', tags: p.tags ?? [], area: foilOf(p) }); assert.ok(stampUrl && stampBox[2] > stampBox[0]); n++; assert.ok(shown(at, stampBox), `${called(l)}: ${at} cuts off ${stampBox}`); }
  assert.ok(n > 6, `${n} of them`);
});

test('what looks the same is said to look the same, and both are shown', () => {
  const l = card('Charizard 4'), w = ways('Charizard 4'), dot = own.same['604-4-42382'][0][1];
  assert.deepEqual(w.Unlimited, ['No stamp', 'Yes, a dark one', dot]); assert.deepEqual(w['Black dot error'], w.Unlimited); assert.deepEqual(w.Shadowless, ['No stamp', 'No']);
  assert.match(plan(l, { same: {} }).why, /^look the same: Unlimited \/ Black dot error/, 'without a sentence that says how they differ there are no questions');
});

test('every card of the sample: true answers find the version, no answer is empty, no question has one answer or two alike', () => {
  for (const l of sample.cards) {
    const { card: c, why } = plan(l); assert.ok(c && !why, `${called(l)}: ${why}`); assert.deepEqual(c.v.toSorted(), l.map(p => p.id).toSorted(), `${called(l)}: every version is there`);
    for (const q of c.q) {
      assert.ok(q.a.length > 1, `${called(l)}: ${q.k} has one answer`); assert.equal(new Set(q.a.map(a => a[0])).size, q.a.length, `${called(l)}: two answers to ${q.k} say the same`);
      const all = q.a.flatMap(a => a[1]); assert.equal(new Set(all).size, all.length, `${called(l)}: a version is in two answers to ${q.k}`);
      for (const a of q.a) { assert.ok(a[1].length, 'an answer nobody can give'); assert.match(a[0], /^[^—'"]+$/, `typographic: ${a[0]}`); assert.doesNotMatch(a[0], /undefined|null|\.$/); }
    }
    for (const i of everyone(c).filter(x => real(c, x))) { const { left } = way(c, i); assert.ok(left.includes(i), `${c.v[i]} gets lost`); if (left.length > 1) assert.ok(alike(c, left), `${called(l)}: ${c.v[i]} isn't found`); }
  }
});

test('every way through, with “Not sure” anywhere: no dead end, and nobody is left out who could still be it', () => {
  let ends = 0;
  for (const l of sample.cards) { const { card: c } = plan(l), seen = new Set(), go = (left, skip) => {
    const at = `${left}|${skip}`; if (seen.has(at)) return; seen.add(at); assert.ok(left.length, `${called(l)}: nothing left`); assert.ok(left.some(i => real(c, i)) || left.every(i => c.g[i - c.v.length].n.length), `${called(l)}: an end without a name`); const step = next(c, left, skip); if (!step) { ends++; return; } assert.ok(step.a.length > 1);
    // Whoever holds one of those that are left finds an answer that's true for it: its own, or one of a question that has one for every card
    const says = step.a.map(a => a[0]), whole = step.k === 'shine' || says.includes('Nowhere') && says.some(x => /^(Everywhere but|Only below) the picture$/.test(x)) && says.some(x => /^(Only i|I)n the picture/.test(x)); for (const i of left) if (real(c, i) && !step.q.a.some(a => a[1].includes(i))) assert.ok(whole && skip.length, `${called(l)}, not sure about ${skip}: no true answer to ${step.k} for ${c.v[i]}`);
    for (const a of step.a) { const to = keep(left, step.q, a); assert.ok(to.length && to.length < left.length, `${called(l)}: “${a[0]}” changes nothing`); go(to, skip); } assert.ok(!skip.includes(step.q.k)); go(left, [...skip, step.q.k]);
  }; go(everyone(c), []); }
  assert.ok(ends > 400, `${ends} ends`);
});

// A second opinion from the version's name alone: [name, question, answer, whether it has to be that answer or mustn't]. Reverse holos of the EX sets from Hidden Legends to Power Keepers shine in the picture (photos).
const TRUE = [[/Cosmos holo/, 'look', /^Dots/, 1], [/Cracked Ice/, 'look', /glass/, 1], [/Water Web/, 'look', /pool/, 1], [/Master Ball pattern/, 'sign|balls', /Master Ball/, 1], [/Poké Ball pattern/, 'sign|balls', /Poké Ball/, 1], [/Energy Symbol/, 'sign', /Energy symbol/, 1], [/^(?!.*pattern)/, 'sign|balls', /^(No large|No, or not|Nothing)/, 1],
  [/^Normal$|Non-holo/, 'where', /^Nowhere$/, 1], [/^(?!.*Non-).*(holo|pattern)/, 'where', /^Nowhere$/, 0], [/^Holo$/, 'where', /picture/, 1], [/^Holo$/, 'where', /but the picture|^Nowhere/, 0], [/^Reverse Holo$/, 'where', p => p.set === 'Evolutions' && / Energy /.test(p.name) ? /^Only in the picture$/ : p.d >= 200406 && p.d < 200703 ? /Rare/.test(p.type) || !p.sp?.length ? /^In the picture$/ : /^Only in the picture$/ : p.d >= 202002 && p.d < 202303 && !p.sp?.length ? /^(Everywhere but|Only below) the picture$/ : /^Everywhere but|^All over/, 1], [/Staff/, 'stamp', /“STAFF”/, 1], [/^(?!.*Staff)/, 'stamp', /“STAFF”/, 0], [/^1st Edition/, 'stamp', /^“Edition 1”/, 1],
  [/^(Unlimited|Shadowless|Normal|Holo|(\w+ )?Cosmos holo|.* pattern|Non-holo.*)$/, 'stamp', /^No stamp$/, 1], [/Play! Pokémon stamp/, 'stamp', /Play! Pokémon logo(, nothing else)?$/, 1], [/Battle Academy · (\w+)/, 'stamp', /^A small /, 1], [/^Shadowless/, 'shadow', /^No$/, 1], [/^Unlimited/, 'shadow', /^Yes/, 1], [/^(Shadowless|1st Edition)/, 'year', /^99$/, 1], [/^Unlimited/, 'year', /^98$/, 1], [/Red cheeks/, 'red', /^Red$/, 1]];
test('no answer says something else than the version’s own name', () => {
  let looked = 0;
  for (const l of sample.cards) { const { card: c } = plan(l); for (const q of c.q) for (const a of q.a) for (const i of a[1]) for (const v of real(c, i) ? [nameAt(l, c, i)] : c.g[i - c.v.length].n) { const p = l.find(x => x.id === c.v[i]) ?? l[0]; for (const [name, k, text, yes] of TRUE) if (k.split('|').includes(q.k) && name.test(v) && (real(c, i) || c.g[i - c.v.length].n.length < 2)) { looked++; assert.equal((text.test ? text : text(p)).test(a[0]), !!yes, `${called(l)} “${v}”, ${q.k}: ${a[0]}`); } } }
  assert.ok(looked > 430, `${looked} looked at`);
});

test('cards nobody can be certain about get no questions, with the reason', () => {
  assert.deepEqual(sample.none.map(l => plan(l).why), ['nobody knows what’s different: Trainer kit', 'nobody knows what’s different: Shrouded Fable · Reverse Holo', 'look the same: Holo / Cracked Ice holo', 'no picture of one of them', 'look the same: Play! Pokémon stamp / Play! Pokémon stamp · Cosmos holo · Reverse Holo', 'shine: not certain for Reverse Holo']);
  const l = card('Flygon 5'), changed = more => plan(l.map((p, i) => i ? p : { ...p, ...more })).why;
  assert.match(changed({ variant: 'Holo · Something new' }), /^nobody knows what’s different: Holo · Something new/, 'a kind of version that nobody has looked at yet'); assert.match(changed({ img: null }), /^no picture/);
  assert.match(plan(card('Pikachu 28'), { pairs: {} }).why, /^nobody has compared /, 'two patterns nobody has seen next to each other'); assert.match(plan(card('Pikachu 28').map(p => ({ ...p, d: own.until + 1 }))).why, /^newer than/, 'a set that came out after the patterns were looked at');
  assert.match(plan(card('Flygon 5').map(p => ({ ...p, d: own.until + 1 }))).why, /^newer than/, 'where it shines, too'); assert.equal(plan(card('Turtonator 29').map(p => ({ ...p, d: own.until + 1 }))).why, undefined, 'whether it shines at all is sure in new sets');
});

test('after “Not sure”, nothing is asked that the versions still left can’t be told by', () => {
  const c = { v: ['a', 'b', 'c'], q: [{ k: 'stamp', a: [['No stamp', [0, 1]], ['A star', [2]]] }, { k: 'where', a: [['Nowhere', [0]], ['Only in the picture', [1, 2]]] }, { k: 'look', a: [['Dots', [1]], ['Waves', [2]]], not: ['stamp'] }] };
  assert.equal(next(c, [0, 1, 2]).k, 'stamp'); assert.equal(next(c, [0, 1, 2], ['stamp']).k, 'shine', 'only two places are left, one of them nowhere: does it shine?'); assert.equal(next(c, [1, 2], ['stamp']), null); assert.equal(next(c, [1, 2], ['where']).k, 'stamp');
  assert.deepEqual(next(c, [0, 1], []).a.map(a => a[0]), ['No, or it’s only glossy', 'Yes']);
  // somebody who isn't in any answer stays
  assert.deepEqual(keep([0, 1, 2], { a: [['x', [0]], ['y', [1]]] }, ['x', [0]]), [0, 2]); assert.equal(alike({ v: ['a', 'b'], same: [[[0, 1], 'why']] }, [0, 1]), 'why'); assert.equal(alike({ v: ['a', 'b'] }, [0, 1]), ''); assert.equal(alike({ v: ['a'] }, [0]), '');
});

test('the box with the set’s letters: black on white on reverse holos and patterns, only in sets with photos of it', () => {
  const p = (id, more) => ({ id, pid: +id.split('-')[0], gid: 1, set: 'Paldea Evolved', d: 202306, name: 'Squawkabilly 169', type: 'Uncommon', sp: ['squawkabilly'], variant: 'Normal', ...more }), code = (id, more) => foilFacts(p(id, more), { ...own, rooms }).code;
  assert.deepEqual([code('1-n'), code('1-r', { variant: 'Reverse Holo' }), code('1-h', { variant: 'Holo', type: 'Rare' }), code('1-h', { variant: 'Cosmos holo', stamp: 1 })], ['plain', 'flip', 'plain', 'plain']);
  assert.deepEqual(['Poké Ball pattern', 'Master Ball pattern'].flatMap(variant => ['Prismatic Evolutions', 'Black Bolt'].map(set => code('1-h', { variant, set, d: 202507, stamp: 1 }))), ['flip', 'flip', 'flip', 'flip']);
  for (const set of ['Twilight Masquerade', 'Destined Rivals', 'Crown Zenith', 'Delta Reign']) assert.equal(code('1-r', { set, variant: 'Reverse Holo' }), null, set); // no photo of the box yet, or no such box
  assert.equal(code('1-r', { variant: 'Reverse Holo', name: 'Basic Grass Energy', sp: [], tags: ['basic-energy'] }), null); assert.equal(code('1-h', { variant: 'Pokémon Day 2025 · Reverse Cosmos holo', stamp: 1 }), null); assert.equal(code('1-h', { variant: 'Prerelease', stamp: 1 }), null, 'nobody knows for certain whether it’s a reverse holo');
  assert.ok(own.code.length >= 15); const sets = new Set(json('../site/foilrooms.json') && own.code); assert.equal(sets.size, own.code.length);
});
test('stamps in words', () => {
  const say = (name, id) => { const p = card(name).find(x => x.id === id); return stampOf(p, { differs: sample.differs[p.id], hand: hand[p.id], logos, known }); };
  assert.equal(say('Combusken 13', '148728-r').say, 'The Arena Cup shield and “STAFF”'); assert.equal(say('Great Ball 164', '268114-n').say, 'A small Cinderace and the number 55'); assert.equal(say('Alakazam 1', '42346-h').key, ''); assert.equal(say('Great Ball 164', '476118-n').key, 'play');
  assert.equal(stampOf({ id: '1-h', variant: 'A promo nobody knows', set: 'X', name: 'X', d: 202001, type: 'Promo', img: 'x' }, { known }), null);
});

// The piece of a card that an answer's picture shows, as the client cuts it: never past the card's edge. Or two pieces beside each other, upright ones
const shown = ([x, y, w, ...more], box, high = more.length ? 1.5 : .75) => { if (more.length && shown(more, box, 1.5)) return true; const h = Math.min(1, w * high * 63 / 88); w = Math.min(1, w); const l = Math.max(0, Math.min(1 - w, x - w / 2)), t = Math.max(0, Math.min(1 - h, y - h / 2)); return box[0] >= l - .01 && box[1] >= t - .01 && box[2] <= l + w + .01 && box[3] <= t + h + .01; };
test('the picture of an answer shows what makes it different', () => {
  let looked = 0, both = 0;
  for (const l of sample.cards) { const { card: c } = plan(l), q = c.q.find(x => /^(stamp|rank)$/.test(x.k)); if (!q) continue;
    const all = q.a.filter(a => real(c, a[1][0])).map(a => { const p = l.find(x => x.id === c.v[a[1][0]]), s = stampOf(p, { differs: sample.differs[p.id], hand: hand[p.id], logos, known }); return { a, s, parts: s.key ? s.key.split('+') : [] }; });
    for (const { a, s, parts } of all) { assert.ok(a[2]?.every(Number.isFinite), `${called(l)} “${a[0]}”: no place to look at`); if (!parts.length) continue; assert.ok(s.boxes.some(b => shown(a[2], b)), `${called(l)} “${a[0]}”: nothing of it is on its picture`);
      if (q.k === 'stamp' && parts.length === 2) { both++; assert.equal(seenIn(a[2], s).length, 2, `${called(l)} “${a[0]}”: only one of them is on its picture`); }
      for (const o of all) { const more = parts.map((x, i) => o.parts.includes(x) ? -1 : i).filter(i => i >= 0); if (o.parts.length === parts.length - 1 && more.length === 1) { looked++; assert.ok(shown(a[2], s.boxes[more[0]]), `${called(l)} “${a[0]}” beside “${o.a[0]}”`); } } } }
  assert.ok(looked > 20 && both > 20, `${looked} and ${both} looked at`);
});

test('stamps far from each other are both close up: a shield on the right, STAFF or 1st Place on the left', () => {
  let two = 0; for (const l of sample.cards) for (const q of plan(l).card.q) if (/^(stamp|rank)$/.test(q.k)) for (const [say, , at] of q.a) { if (at.length > 3) { two++; assert.equal(at.length, 6); assert.ok(at[2] < .6 && at[5] < .6, `${called(l)} “${say}”: ${at}`); } else if (q.k === 'stamp' && /and “(STAFF|\dst Place)”$/.test(say)) assert.ok(at[2] < .6, `${called(l)} “${say}”: ${at}`); }
  assert.ok(two > 12, `${two} of them`);
});

// Photos of 14 of them show it, and the words used to say "nothing else" beside the shield
test('Trainers of the International Championships: the large logo in their foil is in the words, and close up beside the shield', () => {
  let ours = 0, lacking = 0; for (const name of ['Choice Band 121A', 'Ultra Ball 135', 'Quick Ball 237', 'Ultra Ball 150', 'Nest Ball 181', 'Buddy-Buddy Poffin 144']) { const l = card(name), { card: c } = plan(l), q = c.q.find(x => x.k === 'stamp');
    for (const i of everyone(c)) { if (!/(North America|Europe|Oceania)( International)? Championship/.test(nameAt(l, c, i))) continue; const a = q.a.find(x => x[1].includes(i)); assert.match(a[0], /^A large Play! Pokémon logo in the foil(,| and) the .+ shield/, `${name}: ${nameAt(l, c, i)}`); assert.equal(a[2].length, 6, 'two pieces beside each other'); if (real(c, i)) ours++; else lacking++;
      if (/shield(, nothing else)?$/.test(a[0])) { const [x, y, w] = a[2]; assert.ok(x < .55 && y > .6 && w > .5, `${name} “${a[0]}”: the logo is under the text, at the left: ${a[2]}`); assert.ok(a[2][3] > .8 && a[2][4] < .5, 'and the shield beside the picture'); } } }
  assert.ok(ours > 13 && lacking > 7, `${ours} and ${lacking} looked at`); const say = ways('Ultra Ball 135'); assert.deepEqual(say['Oceania Championships, Oceania Championships · Staff, Oceania Championships · Top 8, Oceania Championships · Champion'], ['A large Play! Pokémon logo in the foil and the Oceania Championships shield']);
  assert.deepEqual(Object.values(ways('Choice Band 121A')).flat().map(x => x.replace('A large Play! Pokémon logo in the foil', '…')), ['… and the North America Championships shield, nothing else', '… and the Oceania Championships shield', '…, the North America Championships shield and “STAFF”']);
  const p = card('Choice Band 121A')[0]; assert.ok(stampOf(p, { differs: sample.differs[p.id], hand: hand[p.id], logos, known }).boxes[1][2] < .925, 'its shield is whole in the picture: it’s a little further left than others of that year');
});

test('no two answers about stamps have pictures that show the same', () => {
  let looked = 0;
  for (const l of sample.cards) { const { card: c } = plan(l), q = c.q.find(x => /^(stamp|rank)$/.test(x.k)); if (!q) continue; const seen = new Map();
    for (const a of q.a) { const i = a[1][0], g = c.g?.[i - c.v.length]; if (g && !g.st) continue; const p = g ? { ...l.find(x => x.id === c.v[g.of]), st: undefined, stamp: 1, variant: g.n[0] } : l.find(x => x.id === c.v[i]), s = stampOf(p, { differs: g ? undefined : sample.differs[p.id], hand: g ? undefined : hand[p.id], logos, known }); if (!s?.key) continue;
      const see = seenIn(a[2], s).join('+'); looked++; assert.ok(see, `${called(l)} “${a[0]}” shows nothing`); assert.ok(!seen.has(see), `${called(l)}: “${a[0]}” shows the same as “${seen.get(see)}”`); seen.set(see, a[0]); } }
  assert.ok(looked > 90, `${looked} looked at`);
  // STAFF stands far below the shields of these. As wide as one can read it, its picture would be the same for both shields
  const two = [['FEDERAL|A'], ['FEDERAL|A', 'gold:STAFF'], ['FEDERAL|B'], ['FEDERAL|B', 'gold:STAFF']].map(on => ({ on, boxes: [[.7, .5, .95, .6], [.1, .9, .3, .95]].slice(0, on.length) })), at = piecesOf(two, .45).map((x, i) => seenIn(x, two[i]).join('+')); assert.deepEqual(at, two.map(s => s.on.join('+')));
});

test('a version that the catalog doesn’t have gets the answer that’s true for it, and leaves the list once it’s there', () => {
  let ghosts = 0;
  for (const l of sample.cards) { const { card: c } = plan(l); for (const i of everyone(c).filter(x => !real(c, x))) { ghosts++; const { said, left } = way(c, i), g = c.g[i - c.v.length]; assert.ok(said.length, `${called(l)}: ${g.n} is never asked for`); assert.ok(left.includes(i)); assert.ok(g.of < c.v.length);
    assert.ok(closest(c, left).length && closest(c, left).every(j => real(c, j)), 'the closest ones are ours'); for (const j of left) if (real(c, j)) assert.equal(next(c, left)?.a.some(a => a[1].includes(i)), false, `${called(l)}: ${g.n} would be taken for ${c.v[j]}`); } }
  assert.ok(ghosts > 12, `${ghosts} of them`);
  // One of ours is taken out of the catalog and put on the list instead: nobody who holds it is told that it's another one. And back in, the list lets go of it by itself
  const l = card('Combusken 13'), gone = l.find(p => /Arena.*Staff/.test(p.variant)), of = l.find(p => /^Arena(?!.*Staff)/.test(p.variant)), rest = l.filter(p => p !== gone), missing = { [of.id]: [{ name: gone.variant, from: 'test' }] }, c = plan(rest, { missing }).card, ghost = c.v.length;
  assert.deepEqual(c.g.map(g => g.n), [[gone.variant]]); assert.deepEqual(way(c, ghost), { said: ['The Arena Cup shield and “STAFF”'], left: [ghost] }); assert.equal(closest(c, [ghost])[0], c.v.indexOf(of.id), 'the closest is the same without STAFF');
  assert.equal(way(plan(rest, { missing: {} }).card, c.v.indexOf(of.id)).said[0], 'The Arena Cup shield', 'without the list nothing says that there’s one with STAFF');
  const here = [], all = questionsFor(l, { differs: sample.differs, hand, logos, known: { ...known, missing }, here: (p, name) => here.push(name) }).card; assert.equal(all.g, undefined); assert.deepEqual(here, [gone.variant]);
});

test('no answer is true for two versions, and a name that doesn’t fit its stamp is noticed', () => {
  // As the shop's list had them before build/catalog.js set them right: "League Promo" and "League Promo (Staff)" with the same ball, one league's name for three places and another's for the fourth
  const as = (name, find, more) => plan(card(name).map(p => find.test(p.variant) ? { ...p, ...more(p) } : p)).why;
  assert.match(as('Garchomp C 60', /promo/, p => ({ variant: p.variant.replace('Championship', 'League'), st: p.st.split(';').at(-1) })) ?? '', /^doesn’t fit together/); assert.match(as('Klefki 66', /4th/, p => ({ variant: 'League promo · 4th Place · Reverse Holo', st: p.st.split(';')[1] })) ?? '', /^doesn’t fit together/); assert.match(as('Magcargo 24', /3rd/, p => ({ variant: p.variant.replace('League Challenge', 'Pokémon League'), st: p.st.replace(',LEAGUE%7CCHALLENGE', '') })) ?? '', /should have the same stamp$/);
  { const l = card('Combusken 13'), of = l.find(p => /^Arena(?!.*Staff)/.test(p.variant)), on = stampOf(of, { hand: hand[of.id], logos, known }).on; assert.match(plan(l, { missing: { [of.id]: [{ name: 'Judge', say: '“STAFF”', keys: ['gold:STAFF'], maybe: on, from: 'test' }] } }).why ?? '', /^two answers: /, 'one that may have the shield beside its STAFF, nobody has shown'); }
  // The same with the answers themselves: one version too few in an answer, one too many, or "nothing else" left out
  const stamp = (...on) => ({ stamp: { on, said: on, maybe: [], boxes: [] }, where: 'not', edge: 'pic', look: null, sign: '' }), facts = [{ ...stamp(), where: 'no' }, stamp('ball'), stamp('ball', 'gold:STAFF')], c = a => ({ v: ['a', 'b', 'c'], q: [{ k: 'stamp', a }] });
  assert.equal(bothTrue(c([['No stamp', [0]], ['A ball, nothing else', [1]], ['A ball and “STAFF”', [2]]]), facts), ''); assert.equal(bothTrue(c([['No stamp', [0]], ['A ball', [1]], ['A ball and “STAFF”', [2]]]), facts), '“A ball” is true for c, too'); assert.match(bothTrue(c([['No stamp', [0, 1]], ['A ball and “STAFF”', [2]]]), facts), /isn’t (certain|true) for b$/);
  assert.equal(bothTrue({ v: ['a', 'b', 'c'], q: [{ k: 'where', a: [['Nowhere', [0]], ['Everywhere but the picture', [1]]] }] }, facts), '“Everywhere but the picture” is true for c, too'); assert.match(bothTrue({ v: ['a', 'b', 'c'], q: [{ k: 'where', a: [['Nowhere', [0]], ['Only in the picture', [1, 2]]] }] }, [facts[0], { ...facts[1], where: 'pic', edge: 'more' }, { ...facts[2], where: 'pic' }]), /isn’t true for b$/, 'gold behind the words, too');
  for (const l of sample.cards) { const facts = l.map(p => ({ stamp: stampOf(p, { differs: sample.differs[p.id], hand: hand[p.id], logos, known }) })); assert.equal(odd(l, facts), '', called(l)); }
});

test('Base Set: every print is in the table, with its shadow and its cheeks', () => {
  assert.deepEqual(['Unlimited', 'Shadowless', '1st Edition'].map(v => own.base[v].year), ['98', '99', '99']); assert.deepEqual([own.base['E3 stamp'], own.base['E3 stamp · Red cheeks']], [{ shadow: 1, red: 0 }, { shadow: 0, red: 1 }], 'the one with yellow cheeks has the shadow, the one with red cheeks doesn’t');
  for (const l of sample.cards.filter(l => l[0].set === 'Base Set')) for (const p of l) assert.ok(own.base[p.variant], `${called([p])}: ${p.variant}`); const l = card('Alakazam 1'), v = l.map(p => p.variant === 'Shadowless' ? { ...p, variant: 'Fourth print' } : p); assert.ok(plan(v).why, 'a print that isn’t in it: no questions');
});

test('Trainers and Energies have no type: nothing is said about type symbols', () => {
  const trainer = { sp: [], tags: ['trainer'] }, energy = { sp: [], tags: [] }, special = { sp: [], tags: ['special-energy'] }, pokemon = { sp: [1], tags: [] }; let types = 0;
  for (const x of new Set([...Object.keys(rooms.tells).filter(x => x !== 'rays'), 'symbols', 'bigsign', 'chevron', 'tiles', 'energies'])) { types += /type/.test(lookOf(x, rooms, pokemon) ?? ''); for (const p of [trainer, energy, special]) assert.doesNotMatch((lookOf(x, rooms, p) ?? '').replace('symbols of every type', ''), /\btype|of its|around the/, x); }
  assert.ok(types >= 3); assert.match(lookOf('symbols', rooms, trainer), /Poké Balls/); assert.doesNotMatch(lookOf('symbols', rooms, energy), /Poké Ball/); for (const x of ['symbols', 'bigsign']) assert.match(lookOf(x, rooms, special), /[Cc]oins? with a star/);
});

test('at the end: what to compare, a word about doubtful versions, and no label of ours on the pictures', () => {
  const at = (name, v) => { const l = card(name), { card: c } = plan(l), i = c.v.indexOf(l.find(p => p.variant === v).id); return { said: facts(c, i), note: c.note?.find(([j]) => j === i)?.[1] }; };
  assert.deepEqual(at('Combusken 13', 'Arena Cup Championships · Reverse Holo').said[0], ['Stamp', 'The Arena Cup shield, nothing else']); assert.deepEqual(at('Flygon 5', 'Holo').said.map(x => x[1]).slice(0, 2), ['None', 'Only in the picture']); assert.deepEqual(at('Pikachu 58', 'E3 stamp · Red cheeks').said.slice(0, 2), [['Stamp', 'A gold E3, nothing else'], ['Cheeks', 'Red']]);
  assert.match(at('Bruno 121', 'Play! Pokémon stamp · Holo').note, /^Shops list this version\./); assert.equal(at('Bruno 121', 'Play! Pokémon stamp · Non-holo').note, undefined);
  for (const l of sample.cards) { const { card: c } = plan(l); for (const i of everyone(c).filter(x => real(c, x))) { const said = facts(c, i); assert.ok(said.length, `${called(l)}: nothing to compare for ${c.v[i]}`); for (const x of said.flat()) assert.match(x, /^[^—'"]+$/); assert.equal(new Set(said.map(String)).size, said.length); } }
  assert.equal(unlabeled('tag,left,.1,.5,.2;first,left,.1,.6,.2'), 'first,left,.1,.6,.2'); assert.equal(unlabeled(undefined), ''); assert.ok(card('Pikachu 60').some(p => /(^|;)tag,/.test(p.st ?? p.img.split('#v=')[1] ?? '')), 'the sample has one with a label');
  for (const [id, say] of Object.entries(own.notes)) { assert.match(id, /^\d+(-\w+)?$/); assert.match(say, /^[^—'"]+\.$/); } for (const l of Object.values(own.missing)) for (const m of l) { assert.match(m.from, /https:\/\//, `${m.name}: who says so?`); assert.match(`${m.name}${m.say ?? ''}`, /^[^—'"]+$/); }
});

test('site/finder.json: every pair has its evidence and is written in one order, every pattern has words', () => {
  for (const [pair, where] of Object.entries(own.pairs)) { const [a, b, more] = pair.split('|'); assert.ok(a < b && !more, pair); assert.ok(where.length > 20, `${pair}: where was it seen?`); for (const x of [a, b]) if (!/-many$/.test(x)) assert.ok(lookOf(x, rooms), `no words for ${x}`); assert.notEqual(lookOf(a, rooms), lookOf(b, rooms), `${pair} say the same`); }
  for (const k of ['plain', 'foil']) for (const [name, where] of Object.entries(own[k])) assert.ok(where.length > 15, `${name}: where from?`); for (const l of Object.values(own.same)) for (const [ids, say] of l) { assert.ok(ids.length > 1); assert.match(say, /^[^—'"]+\.$/); }
});

// TCGplayer lists a printing's price one day and not the next, and with it our ids change: 718145, 718145-n
test('what somebody has looked at stays with its version when TCGplayer’s printings come and go', () => {
  const pockets = sample.cards.flat(), maybe = { ...own.maybe, '148728-r': ['a mark nobody has shown'] }, run = (l, more = {}) => finderFiles({ pockets: l, differs: sample.differs, hand, known: { ...own, maybe, rooms, ...more } }), text = r => JSON.stringify(Object.values(r.files).flatMap(f => Object.values(f).map(c => [c.g?.map(x => x.n), c.note, c.m]))), was = run(pockets), keyed = k => pockets.filter(p => { const t = { ...own, maybe }[k]; return t[p.id]; });
  for (const k of ['missing', 'maybe', 'notes']) { const l = keyed(k); assert.ok(l.length, k); for (const p of l) { const other = p.id.includes('-') ? String(p.pid) : `${p.pid}-n`, now = run(pockets.map(x => x === p ? { ...x, id: other } : x)); assert.equal(text(now), text(was), `${called([p])}: ${p.id} is ${other} now`); assert.ok(!now.gone.includes(p.id)); } }
  const [black] = own.same['604-4-42382'][0][0], less = run(pockets.filter(p => p.id !== black)); assert.ok(less.gone.includes(black)); for (const f of Object.values(less.files)) for (const c of Object.values(f)) for (const [ids] of c.same ?? []) assert.ok(ids.every(i => i >= 0), 'a version that’s gone is named as one that looks the same');
  assert.ok(run(pockets, { notes: { ...own.notes, '1-n': 'Nothing.' } }).gone.includes('1-n'), 'the log names what’s gone');
});

test('the files: named after what the card’s versions have in common, two versions are no question', () => {
  const pockets = [...sample.cards, ...sample.none].flat(), { files, left, here } = finderFiles({ pockets, differs: sample.differs, hand, known: { ...own, rooms, missing: { ...own.missing, '272246-h': [{ name: 'Gym stamp (Asia)', from: 'https://example.org/' }] } } });
  assert.ok(files[604]['604-4-42382'].q.length); assert.equal(Object.values(files).flatMap(Object.keys).length, sample.cards.length); assert.deepEqual(left.map(x => x[0]), sample.none.map(l => l[0].grp));
  const none = finderFiles({ pockets: card('Flygon 5').slice(0, 2), known: own }); assert.deepEqual([none.files, none.left, none.here], [{}, [], []]); assert.deepEqual(here.map(([p, name]) => `${called([p])}: ${name}`), ['Radiant Greninja 46 of Astral Radiance: Gym stamp (Asia)']);
  assert.equal(foilFacts(card('Pikachu 26').find(p => /20th/.test(p.variant)), own).where, null, 'what TCGplayer calls a stamped version’s foil isn’t certain');
});

test('two stamps that differ in one thing: both say so', () => {
  const l = card('Flapple 22'), { card: c } = plan(l); assert.deepEqual(c.q[0].a.map(a => a[0]).filter(x => /EB/.test(x)).sort(), ['“EB Games” with a maple leaf', '“EB Games” without a maple leaf']);
  for (const l of sample.cards) for (const q of plan(l).card.q) for (const a of q.a) for (const b of q.a) assert.ok(a === b || !b[0].startsWith(`${a[0]} `) || /number \d/.test(a[0]), `${called(l)}: “${a[0]}” is true for “${b[0]}”, too`);
});

test('scans that carry the dots of a holo’s foil are named, so that they’re taken off where a version doesn’t shine', () => {
  assert.deepEqual(plan(card('Metagross 11')).card.d, [0, 1, 2]); assert.deepEqual(plan(card('Azumarill 1')).card.d?.length, card('Azumarill 1').length); assert.equal(plan(card('Blastoise 16')).card.d, undefined, 'made from the print itself');
  for (const l of sample.cards) assert.equal(!!plan(l).card.d, l.some(p => p.type === 'Holo Rare' && p.d < 201002), called(l));
});

test('the light lies on what’s foil of a card, wherever it is over all of them', () => {
  for (const y of [0, .25, .55, .85, 1]) { const [, a] = litAt('window', false, .5, y), [, b] = litAt('reverse', false, .5, y), [, c] = litAt('reverse', true, .5, y); assert.ok(a > .12 && a < .5, `a holo’s picture: ${a}`); assert.ok(b > .5 && b < .9, `a reverse holo’s text: ${b}`); assert.ok(c > b && c < .9, `a plain mirror is brightest above the light: ${c}`); assert.ok(litAt('full', true, .5, y)[1] <= 1 && litAt(undefined, false, .5, y)[1] < .9); }
  assert.deepEqual([0, 1].map(x => litAt('full', false, x, 0)[0].toFixed(2)), ['0.12', '0.88'], 'never past its sides');
});

test('balls and symbols behind the words are shown close up, whole', () => {
  for (const l of sample.cards) for (const q of plan(l).card.q) if (q.k === 'sign') for (const [say, , [x, y, w]] of q.a) { assert.ok(w > .5 && w < .75, say); assert.ok(shown([x, y, w], [.29, .53, .71, .83]) && x === .5, `${called(l)}: ${say}`); } else if (q.k === 'balls') for (const [say, , at] of q.a) assert.ok(at[2] < .4, say);
});
