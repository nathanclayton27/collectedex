// The display case: up to seven of someone's cards, in an order, with a name. Kept in this browser under "binder-case": { name, cards }.
// As a link it's #case=<how many><the cards>~<name>, behind # where no server sees it. How many comes first, so a link that lost its end on the way is noticed.
import { store } from './pages.js';
import { nowOf } from './moved.js';
import { inOrder, ordered } from './share.js';

const KEY = 'binder-case';
export const MOST = 7, NAME = 32;
const isCard = x => typeof x === 'string' && /^\d+(-\w{1,3})?$/.test(x);
// A name is plain text on one line. Also from a link, which anyone can write: no signs that turn the text around, and no towers of accents.
export const tame = s => [...String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N}\p{M} &.,!?'’“”()♀♂+:#-]/gu, '').replace(/(\p{M})\p{M}+/gu, '$1').replace(/ +/g, ' ').trim()].slice(0, NAME).join('').trim();
export const tidy = o => ({ name: tame(o?.name), cards: [...new Set(nowOf((Array.isArray(o?.cards) ? o.cards : []).filter(isCard)))].slice(0, MOST) });
export const kept = () => { try { return tidy(JSON.parse(store.get(KEY))); } catch { return tidy(null); } };
export const keep = c => store.set(KEY, JSON.stringify(tidy(c))); // whether it was saved

// The card at one place goes to another, and the ones between move up.
export function moved(cards, from, to) { const out = [...cards]; if (from < 0 || from >= out.length) return out; out.splice(Math.min(Math.max(0, to), out.length - 1), 0, ...out.splice(from, 1)); return out; }

// Signs a chat app may leave out of a link when they stand at its end are written in another way.
const word = s => encodeURIComponent(s).replace(/[!'()*.~]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
export const linkOf = ({ name, cards }) => `case=${cards.length}${ordered(cards)}${name ? `~${word(name)}` : ''}`;
// What a link holds, or null when there's not one card in it. cut: some of it is missing.
export function fromLink(text) {
  const [, n, code, name = ''] = String(text).replace(/%7E/gi, '~').match(/^#?case=(\d)([\w-]*)(?:~([^~]*))?/) ?? []; if (!n) return null;
  const { cards } = tidy({ cards: inOrder(code, MOST).filter(Boolean) }); if (!cards.length) return null;
  let said = '', raw = name.replace(/[^\w%-]+$/, '').replace(/%[0-9a-f]?$/i, ''); for (let i = 0; i < 4 && raw && !said; i++) try { said = decodeURIComponent(raw); } catch { raw = raw.replace(/%[0-9a-f]{2}$/i, ''); } // a letter can be cut in half
  return { name: tame(said), cards, ...(cards.length < Math.min(MOST, +n) && { cut: true }) };
}

// Someone's own cards that fit what they typed: each word begins a word of the card's name, set, number, version or year.
const cut = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export function sift(cards, text) { const said = cut(text); if (!said.length) return cards; return cards.filter(c => { const w = cut([c.name, c.set, c.no, c.variant, c.rarity, c.year].join(' ')); return said.every(s => w.some(x => x.startsWith(s))); }); }
