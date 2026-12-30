// The rules of Lights off, without the page (lights.js).
export const TRIES = 5;
export const score = p => p >= 1 ? `${TRIES + 1 - p} ${p === TRIES ? 'try' : 'tries'}` : 'Not found';
// Names as people type them: without accents, dots, hyphens and signs.
export const plain = t => String(t).toLowerCase().replace(/♀/g, ' f').replace(/♂/g, ' m').replace(/\bfemale\b/g, 'f').replace(/\bmale\b/g, 'm').normalize('NFD').replace(/[\u0300-\u036f’'.:]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// The Pokémon in a longer name, as printed on its card: “Hisuian Goodra”, “Gastrodon West Sea”, “Mega Charizard X”.
const within = (list, t) => list.filter(m => ` ${t} `.includes(` ${m[2]} `)).sort((a, b) => b[2].length - a[2].length)[0] ?? null;
// list: [[number, name, plain name], …]. What fits what was typed: from the start of the name, then from the start of a word in it, then a number.
export function suggest(list, typed, not = []) { const t = plain(typed); if (!t) return []; const a = [], b = [], n = /^\d+$/.test(t); for (const m of list) { if (not.includes(m[0])) continue; if (n) { if (String(m[0]).startsWith(t)) (String(m[0]) === t ? a : b).push(m); } else if (m[2].startsWith(t)) a.push(m); else if (m[2].includes(' ' + t) || t.length > 1 && m[2].replace(/ /g, '').startsWith(t.replace(/ /g, ''))) b.push(m); } if (!a.length && !b.length) { const m = within(list, t); if (m && !not.includes(m[0])) return [m]; } return [...a, ...b]; }
export const exact = (list, typed) => { const t = plain(typed).replace(/ /g, ''); return t ? list.find(m => m[2].replace(/ /g, '') === t) ?? within(list, plain(typed)) : null; };
// What was kept: the tries so far, numbers of Pokémon, 0 for "More light".
export function revive(kept, right) { const l = Array.isArray(kept?.tries) ? kept.tries.filter(n => Number.isInteger(n) && n >= 0 && n < 5000).slice(0, TRIES) : [], i = l.indexOf(right); if (i >= 0) l.length = i + 1; return { tries: l, over: i >= 0 || l.length === TRIES, won: i >= 0 }; }
