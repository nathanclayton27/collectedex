// The rules of Mixed-Up Foils, without the page (foils.js).
export const CHECKS = 4, LETTERS = 'ABCDEF';
// Fewer checks are better, and any solved puzzle is better than an open one: 4, 3, 2, 1 for one to four checks, tenths for how many were right at the last one.
export const pointsOf = (won, checks, right) => won ? CHECKS + 1 - checks : right / 10;
export const score = p => p >= 1 ? `${CHECKS + 1 - p} ${p === CHECKS ? 'check' : 'checks'}` : `${Math.round(p * 10)} of 6`;
export const rightOf = at => at.reduce((n, k, i) => n + (k === i), 0);
const count = a => Array.isArray(a) && a.length === 6 && [...a].sort().join('') === '012345';
// What was kept of a game, if it makes sense: { at, log: [arrangements that were checked] }
export const revive = (kept, start) => { const log = Array.isArray(kept?.log) ? kept.log.filter(count).slice(0, CHECKS) : [], won = log.findIndex(l => rightOf(l) === 6); if (won >= 0) log.length = won + 1; return { at: count(kept?.at) ? [...kept.at] : [...start], log, over: won >= 0 || log.length === CHECKS }; };
// Why foil o can't be the one of card c. rooms: the foils with their years and the builds they were on (data/games/mixed-up-foils/foils.json)
const NEVER = { window: 'a card where only the picture shines', frame: 'a card where the picture and the border shine', reverse: 'a reverse holo', full: 'a card that shines all over' };
export function why(c, o) { const y = o.years, year = Math.floor(c.d / 100); if (!y.includes(year)) return year < y[0] ? `That foil didn’t exist before ${y[0]}.` : year > y.at(-1) ? `That foil ended in ${y.at(-1)}.` : `Nobody used that foil in ${year}.`; if (!o.where.includes(c.area.kind)) return `That foil was never on ${NEVER[c.area.kind]}.`; return ''; }
