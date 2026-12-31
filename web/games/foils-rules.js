// The rules of Mixed-Up Foils, without the page (foils.js).
export const CHECKS = 3, LETTERS = 'ABCDEF', BEFORE = 4; // BEFORE: until December 31, 2026 there were four checks. A game that was begun then keeps them.
// Fewer checks are better, and any solved puzzle is better than an open one: 4, 3, 2 for one to three checks (1 for four, as there once were), tenths for how many were right at the last one.
export const pointsOf = (won, checks, right) => won ? BEFORE + 1 - checks : right / 10;
export const score = p => p >= 1 ? `${BEFORE + 1 - p} ${p === BEFORE ? 'check' : 'checks'}` : `${Math.round(p * 10)} of 6`;
export const rightOf = at => at.reduce((n, k, i) => n + (k === i), 0);
const count = a => Array.isArray(a) && a.length === 6 && [...a].sort().join('') === '012345';
// What was kept of a game, if it makes sense: { at, log: [arrangements that were checked], most: how many checks it has }
export const revive = (kept, start) => { const all = Array.isArray(kept?.log) ? kept.log.filter(count) : [], most = all.length && kept.most !== CHECKS ? BEFORE : CHECKS, log = all.slice(0, most), won = log.findIndex(l => rightOf(l) === 6); if (won >= 0) log.length = won + 1; return { at: count(kept?.at) ? [...kept.at] : [...start], log, most, over: won >= 0 || log.length === most }; };
// A card whose foil was right at the last check: it stays.
export const stays = (s, i) => s.log.length > 0 && s.log.at(-1)[i] === i && s.at[i] === i;
// Why foil o can't be the one of card c. rooms: the foils with their years and the builds they were on (data/games/mixed-up-foils/foils.json)
const NEVER = { window: 'a card where only the picture shines', frame: 'a card where the picture and the border shine', reverse: 'a reverse holo', full: 'a card that shines all over' };
export function why(c, o) { const y = o.years, year = Math.floor(c.d / 100); if (!y.includes(year)) return year < y[0] ? `That foil didn’t exist before ${y[0]}.` : year > y.at(-1) ? `That foil ended in ${y.at(-1)}.` : `Nobody used that foil in ${year}.`; if (!o.where.includes(c.area.kind)) return `That foil was never on ${NEVER[c.area.kind]}.`; return ''; }
