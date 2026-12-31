// A stand-in for supabase/results.sql: what its two functions do, once more in JavaScript, for the tests. It isn't part of the site. Its limits come from the script itself.
import { readFileSync } from 'node:fs';

export const SQL = readFileSync(new URL('../supabase/results.sql', import.meta.url), 'utf8');
const between = (s, x) => { const m = SQL.match(new RegExp(`if g not between[^;]*\\b${x} not between (-?\\d+) and (\\d+)`)) ?? SQL.match(new RegExp(`if (?:[^;]* or )?${x} not between (-?\\d+) and (\\d+)`)); return n => n >= +m[1] && n <= +m[2]; };
export const RULES = { most: +SQL.match(/not between 1 and (\d+) then raise/)[1], each: +SQL.match(/jsonb_array_length\(list\) \* (\d+);/)[1], ahead: +SQL.match(/if upto - ms > (\d+)/)[1], game: between(SQL, 'g'), points: between(SQL, 'p'), tries: between(SQL, 't'), secs: between(SQL, 'c') };
const stop = (message, code = 'P0001') => { throw Object.assign(new Error(message), { code }); };
export const stepOf = c => c < 0 ? -1 : c <= 300 ? c - c % 5 : c <= 1800 ? c - c % 15 : Math.min(c - c % 60, 3600);
export function database({ now = () => Date.now() } = {}) {
  const tally = new Map(), rows = new Map(), sent = new Map(), today = () => Math.floor(now() / 864e5) - 20781;
  return {
    tally, rows,
    game_over(who, { list, mine = false }, from = '') {
      if (mine && !who) stop('not signed in', '28000'); if (!Array.isArray(list)) stop('not a list'); if (!list.length || list.length > RULES.most) stop('too many or none');
      const k = who ?? ' ' + from, upto = Math.max(sent.get(k) ?? 0, now()) + list.length * RULES.each; if (upto - now() > RULES.ahead) return -1; sent.set(k, upto); let n = 0;
      for (const x of list) {
        if (!Array.isArray(x) || x.length !== 8 || !x.every(v => v === null || typeof v === 'number')) stop('not a round'); if (!x.every(v => v === null || Number.isInteger(v))) stop('invalid input syntax for type integer', '22P02'); const [g, d, same, p, t, w, c, k] = x;
        if (x.includes(null) || !RULES.game(g) || d < 0 || d > today() + 1 || ![0, 1].includes(same) || !RULES.points(p) || !RULES.tries(t) || ![0, 1].includes(w) || !RULES.secs(c) || ![0, 1].includes(k)) continue;
        if (who) { const id = `${who} ${g} ${d}`; if (rows.has(id)) continue; rows.set(id, [same, p, t, w, c]); } n++; if (!k) { const id = [g, d, same, p, t, w, stepOf(c)].join(' '); tally.set(id, (tally.get(id) ?? 0) + 1); }
      }
      return n;
    },
    game_day(who, { which, what }) { const o = new Map(); for (const [id, n] of tally) { const [g, d, , p, t, w, c] = id.split(' ').map(Number); if (g === which && d === what) { const k = [p, t, w, c].join(); o.set(k, (o.get(k) ?? 0) + n); } } return [...o].map(([k, n]) => [...k.split(',').map(Number), n]).sort((a, b) => b[4] - a[4]); },
    gone(who) { for (const k of rows.keys()) if (k.startsWith(who + ' ')) rows.delete(k); },
  };
}
