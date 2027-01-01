// What the two games about foil need besides their puzzles (build/games.js): what each foil is called and which years and places on a card it was used for, and the names one can answer with.
// The puzzles themselves are made ahead: docs/GAMES.md says how. They only hold ids, so a card that changes its name or picture changes here too.
import fs from 'node:fs';
import path from 'node:path';
import { foilOf } from '../web/foil.js';
import { foilRooms } from './foilrooms.js';

const read = f => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '..', f), 'utf8'));
// → { cosmos: { n: 'Cosmos', y: '1999 to 2012 …', tell, years: [1999, …], where: ['window', …] } }. where: how much of a card shines with it (kind in web/foil.js).
export function foilFacts(pockets, rooms = read('site/foilrooms.json').rooms, kinds = read('site/foils.json').kinds) {
  return Object.fromEntries(foilRooms({ pockets, rooms, kinds }).map(r => [r.key, { n: r.name, y: r.years, tell: r.tell, years: [...new Set(r.list.map(c => Math.floor(c.d / 100)))].sort(), where: [...new Set(r.list.map(c => foilOf(c).kind))].filter(k => k !== 'none').sort() }]));
}
// → [[number, name, its family's number, what its page is called if that isn't just its name in small letters], …] of every Pokémon
export const names = species => species.map(s => [s.id, s.name, s.line, ...(s.slug && s.slug !== s.name.toLowerCase() ? [s.slug] : [])]).sort((a, b) => a[0] - b[0]);
let once = null; const facts = ctx => once ??= foilFacts(ctx.pockets);
export const games = {
  // face: a card whose picture already shows its own foil lies there with the picture of the same card without foil.
  'mixed-up-foils': { cards: e => [...e.cards, ...(e.face ?? []).filter(Boolean)], files: ctx => ({ foils: facts(ctx) }) },
  'lights-off': { files: ctx => ({ foils: facts(ctx), names: names(ctx.species ?? []) }) },
};
