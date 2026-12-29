// How many copies someone has of a card, where it's more than one: { "<card>": 3 }, in this browser under "binder-copies", and in the account of someone who has one (sync.js).
// A card counts only while it's in the collection. All copies but one are spares, for trades.
import { have, store } from './pages.js';
import { nowOf } from './moved.js';
import { decode, encode } from './share.js';

const KEY = 'binder-copies';
export const MANY = 99; // of one card
const isCard = x => /^\d+(-\w{1,3})?$/.test(x), fits = n => Number.isInteger(n) && n > 1;
export const tidy = o => { const out = {}; for (const [id, n] of Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {})) if (isCard(id) && fits(n)) { const now = nowOf([id])[0]; out[now] = Math.min(MANY, Math.max(n, out[now] ?? 0)); } return out; };
let mine = {}, kept = true;
// Read again before every change, so two open tabs don't undo each other's.
export const copies = () => { if (kept) try { mine = tidy(JSON.parse(store.get(KEY))); } catch { mine = {}; } return mine; };
const save = o => { mine = o; kept = store.set(KEY, JSON.stringify(o)); return kept; };
export const copiesOf = c => have.has(c) ? mine[c.id] ?? 1 : 0; // as of the last copies() or change
// 1 or less: just the one, nothing to keep.
export function setCopies(id, n) { const o = { ...copies() }; if (n > 1) o[id] = Math.min(MANY, Math.floor(n)); else delete o[id]; return save(o); }
export const addCopies = (ids, by = 1) => { const o = { ...copies() }; for (const id of ids) o[id] = Math.min(MANY, (o[id] ?? 1) + by); return save(o); };
export const putCopies = o => save(tidy(o));
// Cards taken out of the collection start from one again when they come back, unless that's right away: then it was a slip.
const lost = new Map();
export const forget = ids => { const o = { ...copies() }; let n = 0; for (const id of ids) if (id in o) { lost.set(id, o[id]); delete o[id]; n++; } if (n) save(o); };
export const remember = ids => { const back = ids.filter(id => lost.has(id)); if (!back.length) return; const o = { ...copies() }; for (const id of back) { o[id] = lost.get(id); lost.delete(id); } save(o); };
copies();
// Another tab changed how many there are.
export const watch = redraw => addEventListener('storage', e => { if (e.key === KEY) redraw(); });
// [[card, how many to give away]]
export const spares = () => { const own = new Set(have.list()); return Object.entries(copies()).filter(([id]) => own.has(id)).map(([id, n]) => [id, n - 1]); };
// Totals count one of each card. What the others come to: { n, value }. list: [[card, how many to give away]], price: card → its price or nothing.
export const worthOf = (list, price) => list.reduce((a, [id, n]) => ({ n: a.n + n, value: a.value + n * (price(id) ?? 0) }), { n: 0, value: 0 });
export const besides = ({ n, value }, money) => n ? `plus ${value ? `${money(value)} for ` : ''}${n.toLocaleString('en-US')} spare${n === 1 ? '' : 's'}` : ''; // "plus $7,192 for 468 spares", next to a total

// ── as a link ── #trade=<spares>~<wishes>~<name>~<how many, for those with more than one spare>~<condition, for those where it was said>. Behind #, where no server sees it.
// Links from before December 28, 2026, have no conditions, and the page from before then doesn't mind them.
const by36 = n => n.toString(36), tame = s => String(s ?? '').replace(/[^\p{L}\p{N}\p{M} &.'’-]/gu, '').replace(/ +/g, ' ').trim().slice(0, 24);
const WORN = { NM: 'N', LP: 'L', MP: 'M', HP: 'H', DM: 'D' }, wornOf = k => Object.keys(WORN).find(w => WORN[w] === k);
export function tradeLink({ spares, wishes, name, wear = {} }) {
  const code = encode(spares.map(s => s[0])), order = decode(code), n = new Map(spares), more = order.flatMap((id, i) => n.get(id) > 1 ? [`${by36(i)}.${by36(n.get(id))}`] : []), worn = order.map((id, i) => WORN[wear[id]] ? by36(i) + WORN[wear[id]] : '').join('');
  return `trade=${code}~${encode(wishes)}~${encodeURIComponent(tame(name))}${more.length || worn ? `~${more.join('_') || 0}${worn && `~${worn}`}` : tame(name) ? '' : '~0'}`;
}
export function fromTrade(text) {
  const said = String(text).split('~'), [a = '', b = '', name = '', more = '', worn = ''] = said, ids = a ? decode(a) : [], wishes = b ? decode(b) : [], n = new Map(more.split('_').map(x => x.split('.').map(y => parseInt(y, 36)))); if (!ids.length && !wishes.length) return null;
  const wear = Object.fromEntries([...worn.matchAll(/([0-9a-z]+)([NLMHD])/g)].map(([, i, k]) => [ids[parseInt(i, 36)], wornOf(k)]).filter(([id]) => id));
  return { spares: ids.map((id, i) => [id, Math.min(MANY, Math.max(1, n.get(i) || 1))]), wishes, name: tame(name), ...(Object.keys(wear).length && { wear }), ...(said.length < 3 && { cut: true }) }; // every link has three parts: one with fewer was cut off on its way
}
// What two people could swap: my spares they wish for, and theirs that I do. owned: what I have, for the rest of their lists.
export function fit({ spares, wishes, owned }, them) {
  const want = new Set(them.wishes), lack = new Set(wishes), has = new Set(owned), mine = new Map(spares);
  return { give: spares.filter(([id]) => want.has(id)), take: them.spares.filter(([id]) => lack.has(id)), only: them.wishes.filter(id => has.has(id) && !mine.has(id)), new: them.spares.filter(([id]) => !has.has(id) && !lack.has(id)) };
}
