// What a line in someone's list could mean, when its set isn't one of ours, its name is a letter off or its number is missing. importask.js asks about it; nothing here is taken without an answer.
// The rule for a guess: rather none than a wrong one. A set is only guessed when nearly all the names and numbers under its name exist in it, and don't in any other.
import { alike, bareNo, bareSet, codesOf, numberIn, plain, saidOf, words } from './importer.js';

const MANY = 400; // so many different cards are looked up for one name, and so many names in one list, the ones with the most lines first
const totalIn = s => String(s ?? '').split('/')[1]?.trim().toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1') || '', bare = s => plain(s).replace(/ /g, '');
export function apart(a, b, most = 9) { // how many letters two words are apart; two that changed places are one
  if (Math.abs(a.length - b.length) > most) return most + 1; let two, one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const row = [i]; for (let j = 1; j <= b.length; j++) { row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1); } two = one; one = row; } return one[b.length];
}

// Every card there is by its number, from the two files the search has: rows of data/titles.json, data/numbers.json. sets: data/shelves.json.
export function catalogOf({ rows, numbers, sets }) {
  const byNo = new Map(), known = new Set(), inSet = numbers.sets.map(slug => sets.find(s => s.slug === slug));
  rows.forEach(([key, name], i) => { const w = words(name); known.add(plain(name)); for (const c of numbers.cards[i].split(',')) { const dot = c.indexOf('.'), set = inSet[+c.slice(0, dot)]; if (!dot || !set) continue; const no = c.slice(dot + 1), x = { set, key, name, no, of: totalIn(no), w }, n = bareNo(no); byNo.has(n) ? byNo.get(n).push(x) : byNo.set(n, [x]); } });
  return { byNo, known, sets };
}
// The cards with a line's number and name, in whatever set. exact: the same words, not only alike. What's behind the slash has to be the same where both have it.
export function cardsLike(r, { byNo }, exact = false) { const no = numberIn(r), of = totalIn(r.no) || totalIn(/[A-Z]{0,4}\d+[a-z]?\s*\/\s*[A-Z]*\d+/.exec(r.name)?.[0]), w = words(r.name); return !no || !w.size ? [] : (byNo.get(no) ?? []).filter(x => (!of || !x.of || of === x.of) && alike(w, x.w) >= (exact ? 1 : .5)); }

// Whether a name for a set could be this one: a letter or two off, its words, or one of its codes.
const COMMON = new Set('set sets series base card cards pokemon tcg expansion collection promo promos black star sword shield scarlet violet sun moon diamond pearl heartgold soulsilver ruby sapphire white the and of ex xy sv sm bw dp hs swsh me'.split(' '));
export function sounds(said, set, codes) {
  const a = bare(bareSet(said)), b = bare(bareSet(set.name)); if (!a) return false; if (a === b || a.length > 4 && apart(a, b, 3) <= Math.floor(Math.min(a.length, b.length) / 5)) return true;
  const mine = plain(said).split(' '), its = new Set(plain(set.name).split(' ')), own = mine.filter(w => !COMMON.has(w) && (w.length > 2 || /\d/.test(w))); if (own.length && own.every(w => its.has(w) || w.length > 4 && [...its].some(x => apart(w, x, 2) <= Math.floor(w.length / 5)))) return true;
  return mine.some(w => codes.get(w.replace(/(\d)pt(\d)/, '$1.$2').replace(/^([a-z]+)0+(?=\d)/, '$1')) === set.slug);
}

// Lines with one unknown name for their set → { guess: slug or null, fit, of, near: [{ slug, fit }] }. fit: how many of the "of" different cards are in the guess. near: sets that have at least half of them, for a question without a guess.
export function guessSet(rows, catalog, codes = codesOf(catalog.sets)) {
  const said = rows[0].set || rows[0].code, each = new Map(); for (const r of rows) { const k = `${numberIn(r)}|${plain(r.name)}`; if (numberIn(r) && words(r.name).size && !each.has(k)) each.set(k, r); }
  if (each.size > MANY) [...each.keys()].forEach((k, i, all) => { if (Math.floor(i * MANY / all.length) === Math.floor((i - 1) * MANY / all.length)) each.delete(k); }); // enough to tell, from all over the list
  const of = each.size, by = new Map(); if (!of) return { guess: null, fit: 0, of, near: [] };
  for (const r of each.values()) { const seen = new Map(), w = words(r.name); for (const x of cardsLike(r, catalog)) seen.set(x.set.slug, Math.max(seen.get(x.set.slug) ?? 0, alike(w, x.w))); for (const [slug, l] of seen) { const s = by.get(slug) ?? { slug, fit: 0, same: 0 }; by.set(slug, s); s.fit++; if (l === 1) s.same++; } }
  const about = new Map(catalog.sets.map(s => [s.slug, s])), list = [...by.values()].map(s => ({ ...s, sounds: sounds(said, about.get(s.slug), codes), mixed: !!about.get(s.slug).mixed })).sort((a, b) => b.fit - a.fit || b.same - a.same || b.sounds - a.sounds || a.mixed - b.mixed), [first, second] = list;
  const other = list.find(s => s !== first && s.sounds && !first?.sounds), rest = second?.fit ?? 0; let guess = null;
  if (first && !first.mixed && first.same * 2 >= first.fit && !(other && other.fit * 2 >= first.fit)) {
    // Many cards speak for themselves. With few, the name has to say the same.
    if (of >= 8 ? first.fit >= of * .9 && rest <= of * .5 : of >= 4 ? first.fit >= of - (of > 5) && rest <= of * .4 : false) guess = first.slug;
    else if (first.sounds && first.fit >= Math.max(1, of * .75) && rest < first.fit && !list.some(s => s !== first && s.sounds && s.fit * 2 >= first.fit)) guess = first.slug;
  }
  return { guess, fit: first?.fit ?? 0, of, near: list.filter(s => s.fit * 2 >= of && s.fit * 1.5 >= first.fit).slice(0, 4).map(({ slug, fit }) => ({ slug, fit })) };
}

// A set's cards by their number, both the one we file them under and the printed one.
export const byNumber = cards => { const m = new Map(); for (const c of cards) for (const n of new Set([bareNo(c.pn ?? c.no), bareNo(c.no)])) m.has(n) ? m.get(n).push(c) : m.set(n, [c]); return m; };
// A name that's a letter or two off, at the right number in the right set → that card, or null. cards: what byNumber made. Not when the name is another card's: "Porygon" isn't "Porygon2" with a letter missing.
export function typoOf(r, cards, catalog) {
  const no = numberIn(r), name = plain(String(r.name).replace(/#\s?[A-Z]{0,4}\d+[a-z]?\b/g, ' ').replace(/[([].*?[)\]]/g, ' ').replace(/\s-\s*[A-Z]*\d+[a-z]?\s*(\/\s*[A-Z]*\d+)?/g, ' ')), of = totalIn(r.no); if (!no || name.length < 4 || catalog.known.has(name)) return null;
  const hits = (cards.get(no) ?? []).filter(c => (!of || !totalIn(c.no) || totalIn(c.no) === of)).map(c => ({ c, title: nameOf(c) })).filter(x => apart(name, plain(x.title), 2) <= (name.length > 7 ? 2 : 1)); return hits.length && new Set(hits.map(x => x.title)).size === 1 ? { cards: hits.map(x => x.c), name: hits[0].title } : null;
}
// A card's name without its number: "Clefable 17" → "Clefable".
export const nameOf = c => { const no = String(c.no ?? '').split('/')[0].trim(), n = c.name.replace(/\s*\([^)]*\)/g, '').trim(); return [no, bareNo(no)].filter(Boolean).reduce((s, x) => s.endsWith(` ${x}`) ? s.slice(0, -x.length - 1) : s, n).replace(/ Star$/, ' ★').replace(/ Prism Star$/, ' ◇'); };

// Lines without a number: the cards of the set that have every word of their name in the line, and what else it says about them: "Umbreon alt art".
const KINDS = [[/\b(alt(ernate)?( full)? arts?|aa)\b/, 'alt-art'], [/\b(full arts?|fa)\b/, 'full-art'], [/\brainbow\b/, 'rainbow'], [/\bgold\b/, 'gold'], [/\bsecret\b/, 'secret-rare'], [/\b(illustration rare|ir)\b/, 'illustration-rare'], [/\b(special illustration rare|sir)\b/, 'special-illustration-rare']];
export function severalOf(r, cards) {
  const said = plain(`${r.name} ${r.print}`), have = new Set(plain(String(r.name)).split(' ')), whole = cards.filter(c => { const w = [...words(nameOf(c))].filter(x => !/^\d+$/.test(x)); return w.length && have.has(w[0]) && w.filter(x => !/^(v|vmax|vstar|ex|gx|star|lv|x)$/.test(x)).every(x => have.has(x)); });
  // "Umbreon VMAX" isn't an Umbreon V. A line that says neither can be both.
  const rank = [...have].filter(x => /^(vmax|vstar|v|gx|ex)$/.test(x)), some = rank.length ? whole.filter(c => { const w = words(nameOf(c)); return rank.every(x => w.has(x)) && !(rank.includes('v') && (w.has('vmax') || w.has('vstar'))); }) : whole;
  let list = some; for (const [re, tag] of KINDS) if (re.test(said) && list.some(c => c.tags?.includes(tag))) list = list.filter(c => c.tags?.includes(tag)); return list;
}

// The lines that are left, in groups someone can answer at once: { sets: [{ said, rows, guess, fit, of, near }] in the order of how many lines they have, alone: [{ rows, hits }] lines of a set nobody can tell, whose card is one of a few }
export function groupsOf(missing, catalog) {
  const by = new Map(), codes = codesOf(catalog.sets), sets = [], alone = []; for (const { row, why } of missing) if (why === 'set') { const k = saidOf(row); by.has(k) ? by.get(k).push(row) : by.set(k, [row]); }
  for (const [said, rows] of [...by].sort((a, b) => b[1].length - a[1].length).slice(0, MANY)) {
    const g = said ? guessSet(rows, catalog, codes) : { guess: null, near: [], of: 0 }; if (g.guess || g.of > 2 && g.near.length) { sets.push({ said: rows[0].set || rows[0].code, key: said, rows, ...g }); continue; }
    if (g.of > 2) continue; // many cards, and no set has even half of them
    const same = new Map(); for (const r of rows) { const k = `${numberIn(r)}|${plain(r.name)}|${totalIn(r.no)}`; same.has(k) ? same.get(k).push(r) : same.set(k, [r]); }
    for (const l of same.values()) { const hits = cardsLike(l[0], catalog, true), seen = new Set(), each = hits.filter(x => !seen.has(`${x.set.slug}|${x.no}|${x.key}`) && seen.add(`${x.set.slug}|${x.no}|${x.key}`)); if (each.length && each.length <= 6) alone.push({ said: rows[0].set || rows[0].code, rows: l, hits: each }); }
  }
  return { sets: sets.sort((a, b) => b.rows.length - a.rows.length), alone };
}
