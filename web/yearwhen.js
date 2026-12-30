// When there's a story of the year, for whom, and which cards are in it: what the way to it needs (yeardoor.js). What it says is in yearplan.js, which only loads with the story.
export const LEAST = 9; // a page of a binder. With fewer cards there's no story, only the line that says when there is one
export const FIRST = 2027, day = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;

// Which year's story there is on a day, and whether it's on show (December and January). The first one is that of FIRST: before its December there's nothing of it anywhere. collection.html knows it from here too (build.js).
export function season(t = new Date()) { const m = t.getMonth(), year = t.getFullYear() - (m === 11 ? 0 : 1); return year < FIRST ? null : { year, on: m === 11 || m === 0 }; }
// The last day that counts.
export const until = year => day(year, 12, 31);
export const counted = (ids, since, year) => ids.filter(id => !(since[id] > until(year)));
// n of them, spread over the whole list.
export const spread = (l, n) => l.length <= n ? [...l] : Array.from({ length: n }, (_, i) => l[Math.floor(i * (l.length - 1) / (n - 1))]);
