// Tells the database how rounds went (supabase/results.sql): the game, the day, the result and the seconds. From everybody without anything that says who, and once more with the account of whoever is signed in.
// The nameless part follows the same switch as the visit counter, and browsers that ask not to be tracked. What couldn't be sent stays where it is and goes the next time a game is open.
import { withSent } from './record.js';
import { RULES } from './score.js';

const PART = 60; // so many rounds in one go
// What's left to tell. person: somebody is signed in. count: it may go into the tally. row: as the database wants it, the last number says that it's not for the tally.
export function left(all, { person, count }) {
  const l = [];
  for (const [slug, { id }] of Object.entries(RULES)) for (const [d, [points, tries, flags]] of Object.entries(all[slug]?.r ?? {})) {
    const day = +d, g = all[slug], told = !!g.p?.includes(day); if (person ? g.a?.includes(day) : told || !count) continue;
    const row = [id, day, flags & 1, Math.round(points * 100), tries, flags >> 1 & 1, g.s?.[d] ?? -1, told || !count ? 1 : 0]; if (row.every(Number.isInteger) && row[3] >= 0 && row[3] <= 20000 && tries >= 0 && tries < 100) l.push({ slug, day, row });
  }
  return l;
}
const counts = () => { try { if (localStorage.getItem('binder-count') === 'false') return false; } catch {} return !navigator.globalPrivacyControl && navigator.doNotTrack !== '1'; };
const real = home => location.origin === new URL(home).origin && !navigator.webdriver && !/Headless/.test(navigator.userAgent); // not from a copy of the site, and not from its tests
async function ask({ url, key }, list) {
  const r = await fetch(url + '/rest/v1/rpc/game_over', { method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: JSON.stringify({ list }), signal: AbortSignal.timeout(20_000) }); if (r.ok) return r.json(); const why = await r.json().catch(() => ({})); throw Object.assign(new Error(why.message ?? `HTTP ${r.status}`), { code: why.code });
}
let busy = false, again = false;
// read() → what's kept, change(f): keeps what f makes of it. call: how to ask as the person who's signed in (sync.js), or nothing.
export async function tell(o) {
  if (busy) { again = true; return; } const { cloud, read, change, call } = o; if (!cloud?.results || !real(cloud.home)) return; busy = true;
  try {
    for (let i = 0; i < 6; i++) {
      const count = counts(), l = left(read(), { person: !!call, count }).slice(0, PART); if (!l.length) break; const list = l.map(x => x.row);
      let n; try { n = await (call ? call('game_over', { list, mine: true }) : ask(cloud, list)); } catch (e) { if (!/^(22|23514|P0001)/.test(e.code ?? '')) throw e; console.warn(e); } // refused for good: sending it again wouldn't help
      if (n === -1) break; // too many for now
      change(all => { for (const { slug, day } of l) withSent(all, slug, { ...(call && { a: [day] }), ...(count && { p: [day] }) }); return all; });
    }
  } catch (e) { console.warn(e); } finally { busy = false; if (again) { again = false; tell(o); } }
}
