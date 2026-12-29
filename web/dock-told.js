// What stands on the small cards of the hand (dock.js): someone's own numbers and pictures, from what this browser has saved. No account is needed, and a binder somebody shared has no part in it.
// Numbers that are here already come at once: here(). What they're worth and which are the best needs today's prices, so it's kept until the cards or the day change: worth().
import { copies, spares } from './copies.js';
import { made } from './made.js';
import { getJson, have, store, wish } from './pages.js';
import { address, large } from './pictures.js';

const KEY = 'binder-hand', nf = n => n.toLocaleString('en-US'), read = (k, d) => { try { return JSON.parse(store.get('binder-' + k)) ?? d; } catch { return d; } };
export const some = (n, one, more = one + 's') => `${nf(n)} ${n === 1 ? one : more}`;
export const usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 100 ? 2 : 0 }); // as on My collection
// A short sign for a list of cards: another one as soon as a card comes or goes. Their order doesn't matter.
export const sign = (...lists) => lists.map(l => { let h = 0, n = 0; for (const id of l) { let x = 7; for (const ch of String(id)) x = Math.imul(x, 31) + ch.charCodeAt(0) | 0; h = h + Math.imul(x ^ x >>> 15, 2246822519) | 0; n++; } return `${n}.${(h >>> 0).toString(36)}`; }).join('_');
const today = () => new Date().toISOString().slice(0, 10);
// The binders on someone's shelf, in its order (shelf.js): their own ones, then the pinned ones.
export const shelfOf = (own, pins) => [...own.filter(m => m.slots.some(Boolean)).map(m => ({ key: `made=${m.id}`, name: m.name })), ...(Array.isArray(pins) ? pins : []).filter(p => typeof p?.key === 'string' && !/^(made|plan)=/.test(p.key)).map(p => ({ key: p.key }))];
// What each card says. Nothing there yet: what it's for, never a zero.
export function words({ cards = 0, wishes = 0, spare = 0, binders = 0, usd: value = '', wished = '' }) {
  return {
    cards: [cards ? some(cards, 'card') : 'Your cards and their worth', cards ? value : ''], shelf: [binders ? some(binders, 'binder') : cards ? 'Your top sets' : 'Your own and pinned binders'],
    wish: [wishes ? some(wishes, 'card') + (wished ? `, ${wished}` : '') : 'The cards you’re after'], trades: [spare ? `${some(spare, 'spare')} to swap` : 'Swap cards with friends'], show: ['Case and wall'], settings: ['Your account'],
  };
}
export function here() {
  const ids = have.list(), wants = wish.list(); copies(); const kept = read('hand', null), same = kept?.of === sign(ids, wants) && kept.on === today() ? kept : null, shelf = shelfOf(made(), read('pins', []));
  return { cards: ids.length, wishes: wants.length, spare: spares().reduce((a, x) => a + x[1], 0), shelf, binders: shelf.length, set: [read('prints', true) !== false, read('prizes', false) === true, read('3d', true) !== false], ...(same && { usd: same.usd, wished: same.wished, best: same.best, wants: same.wants, sets: same.sets, whole: true }) };
}
let asked = null, asking = '';
export function worth() {
  const ids = have.list(), wants = wish.list(), of = sign(ids, wants); if (asked && asking === of) return asked; asking = of;
  return asked = (async () => {
    const [{ collect }, all, { sets, eras }] = await Promise.all([import('./tally.js'), getJson('data/all.json'), getJson('data/shelves.json')]), sum = ids => collect({ all, sets, eras, pokemon: [], ids, prizes: true }), mine = sum(ids), wished = sum(wants), files = new Map(), pics = async (l, n) => {
      const out = []; for (const b of l.slice(0, 8)) { if (out.length === n) break; if (!b.set) continue; if (!files.has(b.set)) files.set(b.set, getJson(`data/sets/${b.set}.json`)); const img = (await files.get(b.set)).cards.find(c => c.id === b.id)?.img; if (img && !out.includes(address(img))) out.push(address(img)); } return out; };
    const r = { of, on: today(), usd: usd(mine.value), wished: wants.length ? usd(wished.value) : '', best: await pics(mine.best, 2), wants: await pics(wished.best, 2), sets: [...mine.sets].sort((a, b) => b.have - a.have).slice(0, 5).map(s => ({ key: s.key, name: s.name })) };
    try { localStorage.setItem(KEY, JSON.stringify(r)); } catch {} return r;
  })().catch(e => { asked = null; throw e; });
}
export { large };
