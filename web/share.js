// A collection as a short text, for a link: which cards someone has, without anything about them.
// Ids are "<TCGplayer product>-<printing>". The products go up, so only the steps between them are written: step × 8 + printing, seven bits at a time.
import { nowOf } from './moved.js';

const CODES = ['', 'n', 'r', 'h', '1', 'u', '1h', 'uh'];

// The front page's title, in the tab and in search results: the name alone says nothing about what's here.
export const frontTitle = site => `${site}: every Pokémon card in binders`;

// Binders with a page of their own (build/doors.js): the word in the address for each kind of key. set=aquapolis is /set/aquapolis.
// These addresses are out in the world: links, bookmarks, search engines. A word here never changes.
export const PLACES = { p: 'pokemon', set: 'set', t: 'trainer', artist: 'artist', kind: 'kind', c: 'theme' };
export const pathOf = key => { const at = key.indexOf('='), what = key.slice(0, at); return Object.hasOwn(PLACES, what) ? `${PLACES[what]}/${key.slice(at + 1)}` : `?${key}`; };
export const keyIn = path => { const [, word, slug] = path.match(/^([a-z]+)\/([\w-]+?)(?:\.html)?\/?$/) ?? [], what = Object.keys(PLACES).find(k => PLACES[k] === word); return what ? `${what}=${slug}` : null; };

// Cards with a page of their own for messengers (build/doors.js), so a link to them shows the card.
export const hasDoor = c => !!c.img && (c.price ?? 0) >= 10;

export function encode(ids) {
  const list = ids.map(id => id.match(/^(\d+)(?:-(\w+))?$/)).filter(m => m && CODES.includes(m[2] ?? '')).map(m => +m[1] * 8 + CODES.indexOf(m[2] ?? '')).sort((a, b) => a - b), bytes = [];
  let last = 0;
  for (const n of new Set(list)) { let step = n - last; last = n; while (step > 127) { bytes.push(step % 128 + 128); step = Math.floor(step / 128); } bytes.push(step); }
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decode(text) {
  // A chat app may have stuck a period or a bracket to the end of the link.
  let raw; try { raw = atob(text.replace(/[^\w-]+$/, '').replace(/-/g, '+').replace(/_/g, '/')); } catch { return []; }
  const ids = []; let at = 0, step = 0, by = 1;
  for (const ch of raw) {
    const b = ch.charCodeAt(0); step += (b % 128) * by; by *= 128;
    if (b < 128) { at += step; ids.push(`${Math.floor(at / 8)}${CODES[at % 8] ? `-${CODES[at % 8]}` : ''}`); step = 0; by = 1; } else if (by > 2 ** 42) return [];
  }
  return [...new Set(nowOf(ids))];
}

// The same for cards in an order of their own, with empty pockets between them (made.js). Each step goes up or down, so it's written as 2 × step, or 2 × step + 1 for down; it's never 0, because no card is in there twice. A 0 stands for empty pockets, and how many follows.
export function ordered(slots) {
  const bytes = [], put = n => { while (n > 127) { bytes.push(n % 128 + 128); n = Math.floor(n / 128); } bytes.push(n); }, end = slots.findLastIndex(Boolean) + 1; let last = 0, gap = 0;
  for (const id of slots.slice(0, end)) {
    const m = id && id.match(/^(\d+)(?:-(\w+))?$/), code = m ? CODES.indexOf(m[2] ?? '') : -1; if (code < 0) { gap++; continue; }
    if (gap) { put(0); put(gap); gap = 0; } const n = m[1] * 8 + code, step = n - last; last = n; put(step > 0 ? step * 2 : -step * 2 + 1);
  }
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function inOrder(text, most) {
  let raw; try { raw = atob(String(text).replace(/[^\w-]+$/, '').replace(/-/g, '+').replace(/_/g, '/')); } catch { return []; }
  const out = []; let at = 0, n = 0, by = 1, gap = false;
  for (const ch of raw) {
    const b = ch.charCodeAt(0); n += (b % 128) * by; by *= 128; if (b > 127) { if (by > 2 ** 42) return []; continue; }
    if (gap) { for (let i = 0; i < n && out.length < most; i++) out.push(''); gap = false; } else if (!n) gap = true; else { at += n % 2 ? -(n - 1) / 2 : n / 2; if (at <= 0) return []; out.push(`${Math.floor(at / 8)}${CODES[at % 8] ? `-${CODES[at % 8]}` : ''}`); }
    n = 0; by = 1; if (out.length >= most) break;
  }
  return nowOf(out);
}
