// What the app and the comparison page share: saved settings and the cards someone has.

import { nowOf, renamed } from './moved.js';
import { getFile } from './get.js';

export const SESSION = 'binder-account'; // where the browser keeps that someone is signed in (sync.js)
// Says that something in this browser changed, for the account if someone has one (account.js).
export const kept = key => globalThis.dispatchEvent?.(new CustomEvent('kept', { detail: key }));

// Browsers can refuse localStorage or have no room left. The page goes on with what it couldn't save, until it's closed.
const held = new Map();
export const store = {
  get(key) { if (held.has(key)) return held.get(key); try { return localStorage.getItem(key); } catch { return null; } },
  // Returns whether it was saved. hold: false for what's of no use to a page that couldn't save it.
  set(key, value, hold = true) { try { if (localStorage.getItem(key) === value) return !held.delete(key) || true; localStorage.setItem(key, value); held.delete(key); } catch { if (hold) held.set(key, value); kept(key); return false; } kept(key); return true; },
  held: key => held.has(key),
  bare() { try { return localStorage.getItem('binder-have') === null; } catch { return true; } }, // whether no cards were ever saved here
};
// A setting as it was kept, or d. Another version of the site or somebody's own tinkering may have left something else there: a list is only taken for a list, an object for an object.
export const fits = (v, d) => v == null || d && typeof d === 'object' && (typeof v !== 'object' || Array.isArray(v) !== Array.isArray(d)) ? d : v;
export const read = (k, d) => { try { return fits(JSON.parse(store.get('binder-' + k)), d); } catch { return d; } };

for (const key of ['binder-pins', 'binder-last', 'binder-finds', 'binder-stand']) { const was = store.get(key), now = renamed(was); if (now !== was) store.set(key, now); }

export const getJson = (url, ms) => getFile(url, r => r.json(), ms);

// What a page says when its data didn't come. It loads again by itself once there's internet, and when someone comes back with Back to a page they left while it was loading. Not while they're typing.
let waits = false;
export function lost(text) {
  if (!waits) for (const on of ['online', 'pageshow']) addEventListener(on, e => { if ((on === 'online' || e.persisted) && !document.activeElement?.matches('input,textarea') && !document.querySelector('dialog[open]')) location.reload(); });
  waits = true; if (navigator.onLine !== false) globalThis.loadAgain?.(); return navigator.onLine === false ? 'There’s no internet. This page loads again by itself when it’s back.' : text;
}

// The cards someone has, and the ones they wish for, by their id in the full card list. One list each for the whole site: a card ticked on one page is ticked wherever else it shows.
// A card TCGplayer hadn't priced yet was saved without its printing.
const saved = c => [c.mark ?? c.id, c.pid && String(c.pid)];
// Asks the browser to keep what's saved when it runs out of room. Firefox would put a question to the visitor, so it isn't asked there.
// The day each card was marked, as days since 1970: { "<card>": 20815 }. For what's new since last month, or a diary. Cards marked before December 28, 2026, or that came from a file or an account without one, have none.
const SINCE = 'binder-since', gone = new Map(), today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5); // gone: what was taken off since the page opened, for whoever puts it back
export const daysOf = o => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([id, n]) => /^[0-9a-z-]+$/.test(id) && Number.isInteger(n) && n > 20000 && n < 60000).map(([id, n]) => [nowOf([id])[0], n]));
export const since = () => { try { return daysOf(JSON.parse(store.get(SINCE))); } catch { return {}; } };
// Days from a file or an account. A day that's here already stays, unless it isn't wanted anymore.
export const putSince = (o, all) => { const own = new Set(have.list()), next = Object.fromEntries(Object.entries(all ? daysOf(o) : { ...daysOf(o), ...since() }).filter(([id]) => own.has(id))); store.set(SINCE, JSON.stringify(next)); };
function dated(was, is, now) {
  const o = since(); let n = 0;
  for (const id of is) if (!was.has(id)) { const d = gone.has(id) ? gone.get(id) : now ? today() : 0; if (d && (now && !gone.has(id) || !o[id])) { o[id] = d; n++; } }
  for (const id of was) if (!is.has(id)) { gone.set(id, o[id] ?? 0); if (id in o) { delete o[id]; n++; } }
  if (n) store.set(SINCE, JSON.stringify(o));
}
let asked = false; const holdOn = () => { if (asked || /Firefox/.test(globalThis.navigator?.userAgent)) return; asked = true; try { navigator.storage?.persist?.()?.catch(() => {}); } catch {} };
function listOf(key, days) {
  let mine = new Set(), kept = true, seen; // seen: the text the list was read from last: thousands of cards aren't taken apart again for every letter in the search. kept: false when the last change couldn't be saved, so what's stored is older than this
  // Read again before every change, so two open tabs don't undo each other's ticks.
  const read = () => { if (kept) try { const text = store.get(key); if (text === seen) return mine; const l = JSON.parse(text); seen = text; if (Array.isArray(l)) mine = new Set(nowOf(l.filter(x => typeof x === 'string'))); } catch {} return mine; }, save = () => { seen = undefined; kept = store.set(key, JSON.stringify([...mine])); if (mine.size) holdOn(); };
  const put = (c, on) => { if (on) mine.add(saved(c)[0]); else for (const id of saved(c)) mine.delete(id); };
  return {
    list: () => [...read()],
    has: c => saved(c).some(id => mine.has(id)), // as of the last list(), mark() or replace()
    any: () => mine.size > 0,
    kept: () => kept,
    // now: these were marked today, all that are new.
    replace(ids, now = false) { const was = days && new Set(read()); mine = new Set(nowOf(ids)); save(); days?.(was, mine, now); },
    mark(c, on) { this.markAll([c], on); },
    // Many at once are saved once.
    markAll(cards, on) { const was = new Set(read()); for (const c of cards) put(c, on); save(); days?.(was, mine, true); },
    // Another tab changed it, or the browser brought back a page from before a change.
    watch(redraw) {
      addEventListener('storage', e => { if (e.key === key) redraw(); });
      addEventListener('pageshow', e => { if (e.persisted) redraw(); });
    },
  };
}
// How many rows of a long list were drawn, for this tab: after Back or a reload the page is as long again, so the place is there. (Not in history.state: Safari's engine loses that when one comes back from another page.)
const ROWS = 'binder-rows', rowsKept = () => { try { return Object(JSON.parse(sessionStorage.getItem(ROWS))); } catch { return {}; } };
export const keepRows = n => { try { sessionStorage.setItem(ROWS, JSON.stringify({ ...rowsKept(), [location.pathname]: n })); } catch {} };
export const rowsBefore = () => /^(reload|back_forward)$/.test(performance.getEntriesByType('navigation')[0]?.type) ? +rowsKept()[location.pathname] || 0 : 0;
export const have = listOf('binder-have', dated);
export const wish = listOf('binder-wish');
