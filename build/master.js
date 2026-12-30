// What a set's master set is made of, for the text under its binder (written.js) and for its checklist (checklists.js). Counted the way collectors' sites do: every card with a number once, and every reverse holo of them.
// Not in it: Basic Energies and other cards without a number, and versions that aren't in the packs, like the holo Snivy of Black Bolt. Promos and stamped cards are in sets of their own (stamps.js, shelves.js).
import { open } from './shelves.js';

// The patterns of reverse holos, as they're called in a sentence and beside a box to tick. Ball patterns of one set are added up when there are more than two.
const REVERSE = /^Reverse Holo$/, PATTERN = /^(.+) pattern$/, PEEL = /^Peelable Ditto/, basic = c => c.tags.includes('basic-energy') || / Energy$/.test(c.name), apart = c => !c.no || !/\//.test(c.no) && basic(c);
export const kindOfVersion = v => REVERSE.test(v) ? 'r' : PATTERN.test(v) ? v.match(PATTERN)[1] : PEEL.test(v) ? 'peel' : null;

// Base Set's Machamp came as 1st Edition only, in the starter deck.
export const editionOf = c => (c.variant ?? '').replace(/^(1st Edition) \(deck exclusive\)$/, '$1');
// The cards of a set in the order of its binder, each with its versions: [[first, …]].
export const linesOf = cards => [...Map.groupBy(cards, c => c.grp).values()].map(l => [...l].sort((a, b) => a.vo - b.vo));

// → { cards, versions, base, parts: [[key, how many]], master, loose: { cards, versions, basic }, more: [pocket], editions: [[name, how many]], single }
// Every number from 1 to the last one is there: a set whose cards are still coming in has no master set yet.
const whole = lines => { const by = Map.groupBy(lines.map(l => (l[0].no ?? '').match(/^(\d+)[a-z]?\/(\d+)$/i)).filter(Boolean), m => m[2]), [of, l] = [...by].sort((a, b) => b[1].length - a[1].length)[0] ?? []; return !!of && new Set(l.map(m => +m[1]).filter(n => n <= +of && n > 0)).size === +of; };
// base: cards that count. master: how many cards a master set has, null where nobody would call it that. editions: a set of the first years, printed more than once. single: each card has one version.
export function tally(set) {
  const cards = open(set.cards), lines = linesOf(cards), own = lines.filter(l => !apart(l[0])), loose = lines.filter(l => apart(l[0])), parts = new Map(), more = [];
  for (const l of own) for (const c of l.slice(1)) { const k = kindOfVersion(c.variant ?? ''); if (k) parts.set(k, (parts.get(k) ?? 0) + 1); else more.push(c); }
  // Without a reverse holo to every second common card or so it's another sort of set: a few promos, a trainer kit, the cards of a restaurant.
  const reverse = [...parts.values()].reduce((a, b) => a + b, 0), real = !set.mixed && !set.soon && whole(own) && reverse >= own.length * .2 && more.length < own.length * .1;
  const names = new Map(); for (const c of cards) { const v = editionOf(c); names.set(v, (names.get(v) ?? 0) + 1); } const twice = !set.mixed && !reverse && names.has('1st Edition') && names.size > 1;
  return {
    cards: lines.length, versions: cards.length, base: own.length, parts: [...parts].sort((a, b) => (b[0] === 'r') - (a[0] === 'r') || b[1] - a[1]), master: real ? own.length + reverse : null, more, single: !set.mixed && !set.soon && set.cards.length === linesOf(set.cards).length,
    loose: { cards: loose.length, versions: loose.reduce((a, l) => a + l.length, 0), basic: loose.every(l => basic(l[0])) }, editions: twice ? [...names].sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true })) : [],
  };
}

const num = n => n.toLocaleString('en-US'), many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`, list = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
// "132 reverse holos", "100 Poké Ball and 67 Master Ball reverse holos", "140 ball patterns". short: for the line under a search result.
export function partsOf(t, short) {
  const got = new Map(t.parts), out = [], balls = t.parts.filter(([k]) => / Ball$|^Team Rocket$/.test(k)), rest = t.parts.filter(([k]) => k !== 'r' && k !== 'peel' && !balls.some(b => b[0] === k));
  if (got.has('r')) out.push(many(got.get('r'), 'reverse holo')); for (const [k, n] of rest) out.push(`${num(n)} with the ${k.toLowerCase()} pattern`);
  if (balls.length > 2) out.push(short ? `${num(balls.reduce((a, b) => a + b[1], 0))} with ball patterns` : `${num(balls.reduce((a, b) => a + b[1], 0))} with a ball or Team Rocket pattern (${list(balls.map(([k, n]) => `${k} ${n}`))})`); else for (const [k, n] of balls) out.push(`${num(n)} with the ${k} pattern`);
  if (got.has('peel')) out.push(many(got.get('peel'), 'card with a Ditto to peel', 'cards with a Ditto to peel')); return out;
}
// The sentences on a set's page.
export function masterSays(t, name) {
  if (t.master) {
    const who = [...new Set(t.more.map(c => c.name.replace(/ \d+$/, '')))], not = [t.loose.cards && `the ${t.loose.basic ? many(t.loose.cards, 'Basic Energy', 'Basic Energies') : many(t.loose.cards, 'card')} without a number in this set`, t.more.length && `${t.more.length === 1 ? 'one other version' : `${num(t.more.length)} other versions`} of ${who.length > 3 ? many(who.length, 'card') : list(who)}`].filter(Boolean);
    return `The master set has ${num(t.master)} cards: ${list([many(t.base, 'card'), ...partsOf(t)])}.` + ` Promos and stamped cards don’t count${not.length ? `, nor do${not.length === 1 && /^one /.test(not[0]) ? 'es' : ''} ${not.join(' or ')}` : ''}.`;
  }
  if (t.editions.length === 2 && t.editions[0][1] === t.editions[1][1]) return `Every card was printed as ${list(t.editions.map(e => e[0]))}: ${num(t.versions)} cards for both.`;
  if (t.editions.length) return `It was printed as ${list(t.editions.filter(e => e[1] > 9).map(e => e[0]))}. This binder has ${num(t.versions)} versions.`;
  return t.single && t.cards > 1 ? `Each card has one version, so the whole set is ${num(t.cards)} cards.` : '';
}
