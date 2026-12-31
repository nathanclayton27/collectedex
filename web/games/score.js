// One score for every game, out of 1,000: up to 800 for the result, and up to a quarter of that on top for speed. It isn't kept anywhere, only what it's made of (record.js), so a rule can change here without anybody losing anything.
// id: the game's number in the database (supabase/results.sql). Never change one or give it to another game. slow: after so many seconds speed adds nothing. of: what a result is worth, from the points the game itself gives.
export const RULES = {
  'nine-pockets': { id: 1, slow: 900, of: p => 8 * p, how: 'Each point on the page counts 8 for your score.' },
  'lights-off': { id: 2, slow: 180, of: p => p ? 50 + 150 * p : 0, how: 'The first try is worth 800 points, each further one 150 less.' },
  'not-a-cent-over': { id: 3, slow: 240, of: p => 800 - 40 * (100 - p), how: 'The full amount is worth 800 points, each percent short costs 40.' },
  'from-card-to-card': { id: 4, slow: 480, of: p => 200 * p, how: 'The first try is worth 800 points, each further one 200 less.' },
  'mixed-up-foils': { id: 5, slow: 300, of: p => p < 1 ? 200 * p : [0, 150, 300, 550, 800][p], how: 'One check is worth 800 points, two are worth 550 and three 300.' },
};
export const MOST = 1000;
// r: [points, tries, flags] as in the record, secs: how long it took, or nothing if nobody measured it. Speed only counts for a round that was won.
export function scoreOf(slug, r, secs) {
  const g = RULES[slug]; if (!g || !r) return 0; const base = Math.min(800, Math.max(0, g.of(r[0]))), fast = r[2] & 2 && Number.isFinite(secs) ? Math.max(0, 1 - secs / g.slow) : 0; return Math.round(base * (1 + fast / 4));
}
export const clock = secs => { const s = Math.floor(secs), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = n => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
// Said by a screen reader.
export const spoken = secs => { const s = Math.floor(secs), m = Math.floor(s / 60), n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`; return [m && n(m, 'minute'), (s % 60 || !m) && n(s % 60, 'second')].filter(Boolean).join(' '); };
export const howTo = slug => { const g = RULES[slug]; return g ? `<p>${g.how} Speed adds up to a quarter more, until ${clock(g.slow)}.</p>` : ''; };
