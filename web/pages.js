// What the app and the comparison page share: saved settings and the cards someone has.

import { nowOf } from './moved.js';

export const SESSION = 'binder-account'; // where the browser keeps that someone is signed in (sync.js)
// Says that something in this browser changed, for the account if someone has one (account.js).
export const kept = key => globalThis.dispatchEvent?.(new CustomEvent('kept', { detail: key }));

// Browsers can refuse localStorage; the page still works, it just forgets.
export const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { if (localStorage.getItem(key) === value) return true; localStorage.setItem(key, value); } catch { kept(key); return false; } kept(key); return true; }, // whether it was saved
};

export const getJson = async (url, ms = 30_000) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
};

// What a page says when its data didn't come. It loads again by itself once there's internet, and when someone comes back with Back to a page they left while it was loading. Not while they're typing.
let waits = false;
export function lost(text) {
  if (!waits) for (const on of ['online', 'pageshow']) addEventListener(on, e => { if ((on === 'online' || e.persisted) && !document.activeElement?.matches('input,textarea') && !document.querySelector('dialog[open]')) location.reload(); });
  waits = true; return navigator.onLine === false ? 'There’s no internet. This page loads again by itself when it’s back.' : text;
}

// The cards someone has, and the ones they wish for, by their id in the full card list. One list each for the whole site: a card ticked on one page is ticked wherever else it shows.
// A card TCGplayer hadn't priced yet was saved without its printing.
const saved = c => [c.mark ?? c.id, c.pid && String(c.pid)];
// Asks the browser to keep what's saved when it runs out of room. Firefox would put a question to the visitor, so it isn't asked there.
let asked = false; const holdOn = () => { if (asked || /Firefox/.test(globalThis.navigator?.userAgent)) return; asked = true; try { navigator.storage?.persist?.()?.catch(() => {}); } catch {} };
function listOf(key) {
  let mine = new Set(), kept = true; // kept: false when the last change couldn't be saved, so what's stored is older than this
  // Read again before every change, so two open tabs don't undo each other's ticks.
  const read = () => { if (kept) try { const l = JSON.parse(store.get(key)); if (Array.isArray(l)) mine = new Set(nowOf(l.filter(x => typeof x === 'string'))); } catch {} return mine; }, save = () => { kept = store.set(key, JSON.stringify([...mine])); if (mine.size) holdOn(); };
  const put = (c, on) => { if (on) mine.add(saved(c)[0]); else for (const id of saved(c)) mine.delete(id); };
  return {
    list: () => [...read()],
    has: c => saved(c).some(id => mine.has(id)), // as of the last list(), mark() or replace()
    any: () => mine.size > 0,
    kept: () => kept,
    replace(ids) { mine = new Set(nowOf(ids)); save(); },
    mark(c, on) { read(); put(c, on); save(); },
    // Many at once are saved once.
    markAll(cards, on) { read(); for (const c of cards) put(c, on); save(); },
    // Another tab changed it, or the browser brought back a page from before a change.
    watch(redraw) {
      addEventListener('storage', e => { if (e.key === key) redraw(); });
      addEventListener('pageshow', e => { if (e.persisted) redraw(); });
    },
  };
}
export const have = listOf('binder-have');
export const wish = listOf('binder-wish');
