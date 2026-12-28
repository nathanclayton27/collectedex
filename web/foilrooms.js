// Which entry of the foil room (/foils) a card's foil belongs to. The entries are in site/foilrooms.json; the page, the binders of a foil, the opened card and the build all ask here.
// A room takes whole kinds of foilkinds.js, or part of one: { kind, set, notSet, name, rarity, version, number, among, tag, from, before }, and leaves out what's under not. among: card numbers by set, { "151": "151 205" }.
const TEST = { set: (c, v) => new RegExp(v).test(c.set ?? ''), notSet: (c, v) => !new RegExp(v).test(c.set ?? ''), name: (c, v) => new RegExp(v).test(c.name ?? ''), rarity: (c, v) => new RegExp(v).test(c.rarity ?? c.type ?? ''), version: (c, v) => new RegExp(v, 'i').test(c.variant ?? ''), number: (c, v) => new RegExp(v).test(c.no ?? ''), among: (c, v) => Object.hasOwn(v, c.set ?? '') && v[c.set].split(' ').includes(String(parseInt(c.no))), tag: (c, v) => !!c.tags?.includes(v), from: (c, v) => c.d >= v, before: (c, v) => c.d < v };
const fits = (c, part) => Object.entries(part).every(([k, v]) => TEST[k]?.(c, v) ?? true);
// kind: what kindOf says about the card, [kind, pattern]. → { room, part } or null when nobody has shown us its foil, or not well enough.
export function placeOf(rooms, kind, c) {
  if (!kind) return null;
  for (const room of rooms) for (const p of room.kinds) { const part = typeof p === 'string' ? { kind: p } : p; if (part.kind === kind[0] && fits(c, part) && !part.not?.some(x => fits(c, x))) return { room, part }; }
  return null;
}
export const roomOf = (rooms, kind, c) => placeOf(rooms, kind, c)?.room ?? null;

// "2,309 cards, 2000 to 2026", "81 cards from 1999, 2002 and 2016"
export const cardsText = n => `${n.toLocaleString('en-US')} ${n === 1 ? 'card' : 'cards'}`;
export const andYears = years => /,| and /.test(years) ? ` from ${years}` : `, ${years}`;
// the years of a list of cards, exactly: "1999, 2002 and 2016", "2007 to 2013, 2015, 2016 and 2023 to 2026". A year without a card ends a run
export function yearsText(years) {
  const runs = []; for (const y of [...new Set(years)].sort((a, b) => a - b)) { const last = runs.at(-1); if (last && y === last[1] + 1) last[1] = y; else runs.push([y, y]); }
  const l = runs.flatMap(([a, b]) => a === b ? [String(a)] : b === a + 1 ? [String(a), String(b)] : [`${a} to ${b}`]); return l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
}
