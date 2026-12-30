// A collection as a short text, for a link: which cards someone has, without anything about them.
// Ids are "<TCGplayer product>-<printing>". The products go up, so only the steps between them are written: step × 8 + printing, seven bits at a time.
import { nowOf } from './moved.js';

export const CODES = ['', 'n', 'r', 'h', '1', 'u', '1h', 'uh'];

// What a search engine shows under the front page's title.
export const FRONT_ABOUT = 'Flip through every English Pokémon card in binders: by Pokémon, set, artist or kind of card. Mark the ones you have and see what the rest cost today.';
// The front page's title, in the tab and in search results: the name alone says nothing about what's here.
export const frontTitle = site => `${site}: Flip through every Pokémon card in binders`;

// A binder's title, in the tab, in search results and in a message: what people would type to find it, and how many cards that is. Its name comes first where it's cut off last.
// n: how many cards, first and last: their years. The years only stand there while there's room for them, with the site's name behind.
const ROOM = 46, num = n => n.toLocaleString('en-US'), fits = (...l) => l.find(t => t.length <= ROOM) ?? l.at(-1);
export function tabTitle(key, name, { n, first, last } = {}) {
  const what = key.slice(0, key.indexOf('=')), of = first ? first === last ? `, ${first}` : `, ${first} to ${last}` : '', them = /Pokémon|cards?\b/i.test(name) ? 'cards' : 'Pokémon cards', all = n === 2 ? 'Both' : `All ${num(n ?? 0)}`, its = /^All /.test(name) ? '' : 'all '; // "All Trainer cards: 2,951 cards"
  if (what === 'set') return `${name} card list`;
  if (what === 'p' || what === 't') return !n ? `Every ${name} card` : n === 1 ? `The ${name} card` : fits(`${all} ${name} cards${of}`, `${all} ${name} cards`);
  if (what === 'artist') return !n ? `Every Pokémon card by ${name}` : n === 1 ? `The Pokémon card by ${name}` : fits(`${all} Pokémon cards by ${name}${of}`, `${all} Pokémon cards by ${name}`);
  if (what !== 'kind' && what !== 'c') return name;
  return !n ? `${name}: every ${them.slice(0, -1)}` : n === 1 ? `${name}: one ${them.slice(0, -1)}` : fits(...(key.includes('/') ? [] : [`${name}: ${its}${num(n)} ${them}${of}`]), `${name}: ${its}${num(n)} ${them}`, `${name}: ${its}${num(n)} cards`);
}
// The same in the app, from what the index knows of a binder.
export const titleFor = b => tabTitle(b.key, b.name, { n: b.figures?.cards ?? (b.only && b.base?.count), first: b.first, last: b.last });

// One kind of card in one set: kind=illustration-rare/paldea-evolved is /kind/illustration-rare/paldea-evolved, "Paldea Evolved illustration rares".
const AS_IS = /^(Pokémon|Trainer|Dark|Light|Mega|Delta|Tag|Team|Classic|Poké|Master|Radiant|Prism|Prime|Gold Stars|[A-Z\d]{2,}|[A-Z]-)/;
export const pairName = (kind, set) => kind.slug === 'gallery' ? `${set.name} ${set.slug === 'crown-zenith' ? 'Galarian' : 'Trainer'} Gallery` : kind.slug === 'classic-collection' ? `${set.name} Classic Collection` : `${set.name} ${AS_IS.test(kind.name) ? kind.name : kind.name[0].toLowerCase() + kind.name.slice(1)}`;

// Binders with a page of their own (build/doors.js): the word in the address for each kind of key. set=aquapolis is /set/aquapolis.
// These addresses are out in the world: links, bookmarks, search engines. A word here never changes.
export const PLACES = { p: 'pokemon', set: 'set', t: 'trainer', artist: 'artist', kind: 'kind', c: 'theme' };
export const pathOf = key => { const at = key.indexOf('='), what = key.slice(0, at); return Object.hasOwn(PLACES, what) ? `${PLACES[what]}/${key.slice(at + 1)}` : `?${key}`; };
export const keyIn = path => { const [, word, slug] = path.match(/^([a-z]+)\/([\w-]+?)(?:\.html)?\/?$/) ?? path.match(/^(kind)\/([\w-]+\/[\w-]+?)(?:\.html)?\/?$/) ?? [], what = Object.keys(PLACES).find(k => PLACES[k] === word); return what ? `${what}=${slug}` : null; };

// Cards with a page of their own for messengers (build/doors.js), so a link to them shows the card.
export const hasDoor = c => !!c.img && (c.price ?? 0) >= 10;

// Which sets the cards with these ids are in. data/where.json has the TCGplayer products of each set, going up, as the steps between them in base 36 (packProducts).
export const packProducts = pids => { let last = 0; return [...new Set(pids)].sort((a, b) => a - b).map(n => { const step = n - last; last = n; return step.toString(36); }).join(' '); };
export function setsWith(ids, sets) {
  const want = new Set(ids.map(id => parseInt(id))), has = row => { let n = 0; for (const step of row.split(' ')) if (want.has(n += parseInt(step, 36))) return true; return false; };
  return sets.filter(([, row]) => row && has(row)).map(([slug]) => slug);
}

export function encode(ids) {
  const list = ids.map(id => id.match(/^(\d+)(?:-(\w+))?$/)).filter(m => m && CODES.includes(m[2] ?? '')).map(m => +m[1] * 8 + CODES.indexOf(m[2] ?? '')).sort((a, b) => a - b), bytes = [];
  let last = 0;
  for (const n of new Set(list)) { let step = n - last; last = n; while (step > 127) { bytes.push(step % 128 + 128); step = Math.floor(step / 128); } bytes.push(step); }
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// A chat app may have stuck a period or a bracket to the end of the link, or cut it. One letter too many after groups of four holds nothing whole, and atob refuses all of it for that.
const bytesOf = text => { const t = String(text).replace(/[^\w-]+$/, '').replace(/-/g, '+').replace(/_/g, '/'); try { return atob(t.length % 4 === 1 ? t.slice(0, -1) : t); } catch { return null; } };
function read(text) {
  const raw = bytesOf(text); if (raw === null) return [];
  const ids = []; let at = 0, step = 0, by = 1;
  for (const ch of raw) {
    const b = ch.charCodeAt(0); step += (b % 128) * by; by *= 128;
    if (b < 128) { at += step; ids.push(`${Math.floor(at / 8)}${CODES[at % 8] ? `-${CODES[at % 8]}` : ''}`); step = 0; by = 1; } else if (by > 2 ** 42) return [];
  }
  return ids;
}
const unique = ids => [...new Set(nowOf(ids))];
export const decode = text => unique(read(text));

// What a link to a collection holds: how many cards (in base 36) and a period, then the cards. cut: some of them are missing. Older links have only the cards.
export const packed = ids => { const code = encode(ids); return `${read(code).length.toString(36)}.${code}`; };
export function unpacked(text) { const [, n, code] = /^(?:([0-9a-z]{1,4})\.(?=[\w-]))?(.*)$/s.exec(String(text)), ids = read(code); return { ids: unique(ids), cut: n !== undefined && ids.length < parseInt(n, 36) }; }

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
  const raw = bytesOf(text); if (raw === null) return [];
  const out = []; let at = 0, n = 0, by = 1, gap = false;
  for (const ch of raw) {
    const b = ch.charCodeAt(0); n += (b % 128) * by; by *= 128; if (b > 127) { if (by > 2 ** 42) return []; continue; }
    if (gap) { for (let i = 0; i < n && out.length < most; i++) out.push(''); gap = false; } else if (!n) gap = true; else { at += n % 2 ? -(n - 1) / 2 : n / 2; if (at <= 0) return []; out.push(`${Math.floor(at / 8)}${CODES[at % 8] ? `-${CODES[at % 8]}` : ''}`); }
    n = 0; by = 1; if (out.length >= most) break;
  }
  return nowOf(out);
}
