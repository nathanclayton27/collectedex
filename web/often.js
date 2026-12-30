// How often this browser saves. A save always sends everything someone has, so someone with 10,000 cards who ticks one every second would send most of a gigabyte in an hour, and the database (supabase/savelimit.sql) stops taking it long before that.
// So each save takes time: 100 kB a minute, up to a quarter of an hour ahead of the clock. With 1,000 cards that's the first fifty saves right after the marks, and then one every 18 seconds, each with everything since the last.
// Another quarter of an hour is kept back for whoever stops for a moment or leaves the page. When a tab is closed a save doesn't get through any more, so what's marked has to be gone by then.
import { store } from './pages.js';

const KEY = 'binder-often', MS = .6, AHEAD = 15 * 60_000, RESERVE = 15 * 60_000, MOST = 90 * 60_000; // KEY: the moment up to which this browser has saved, in all its tabs. MS: for each byte
let here = 0; // for a browser that stores nothing
// Further ahead than MOST, which no save gets to: the clock was wrong when that was written down. Then it doesn't count, or this browser would hardly ever save again.
const upTo = now => { const to = Math.max(here, +store.get(KEY) || 0, now); return to > now + MOST ? now : to; }, keep = to => { here = Math.round(to); store.set(KEY, String(here), false); };

// How long the next save has to wait, in ms. Almost always 0. rest: with the part that's kept back.
export const wait = ({ rest = document.visibilityState === 'hidden', now = Date.now() } = {}) => Math.max(0, upTo(now) - now - AHEAD - (rest ? RESERVE : 0));
// length: of what's sent, as JSON. In the database it's a little more, and every save costs 2,000 bytes there.
export const spent = (length, now = Date.now()) => keep(upTo(now) + (2000 + length * 1.25) * MS);
// The database said it's too much for now (PT429). The next try comes in five minutes when nobody is marking, and in twenty while somebody still is.
export const NOT_NOW = 'PT429', hold = (now = Date.now()) => keep(Math.max(upTo(now), now + AHEAD + RESERVE + 5 * 60_000));
