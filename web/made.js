// Binders someone puts together themselves: any card, in any pocket. Kept in this browser under "binder-made", and in the account of someone who has one (sync.js).
// One is { id, name, size, slots }: slots are its pockets in order, a card's id or '' for an empty one, always whole pages of them.
import { store } from './pages.js';
import { nowOf } from './moved.js';
import { ordered, inOrder } from './share.js';

const KEY = 'binder-made', NAME = 60;
export const MOST = 1800; // cards in one binder: 200 full pages of nine
export const nameless = 'My binder';
const isCard = x => typeof x === 'string' && /^\d+(-\w{1,3})?$/.test(x), isSize = x => /^[1-9](x[1-9])?$/.test(x);
export const perPage = size => { const [, c, r] = String(size).match(/^(\d)(?:x(\d))?$/) ?? [0, 3, 3]; return c * (r ?? c); };

// How many pockets that can be: whole pages, so MOST cards always fit, and doing it twice changes nothing.
const room = per => Math.ceil(MOST / per) * per;

// Whole pages, at least one, and no card twice: it keeps the first pocket it was in. With too many pockets the empty ones go, never a card.
export function whole(slots, size) {
  const per = perPage(size), seen = new Set(); let out = slots.map(id => id && seen.size < MOST && !seen.has(id) && seen.add(id) ? id : '');
  if (out.length > room(per)) out = out.slice(0, out.findLastIndex(Boolean) + 1); if (out.length > room(per)) out = out.filter(Boolean);
  const n = Math.max(1, Math.ceil(out.length / per)) * per; return [...out, ...Array(n - out.length).fill('')];
}
export function tidy(b) {
  if (!b || typeof b !== 'object' || !/^[a-z0-9]{4,16}$/.test(b.id) || !Array.isArray(b.slots)) return null; const size = isSize(b.size) ? String(b.size) : '3';
  return { id: b.id, name: String(b.name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME) || nameless, size, slots: whole(nowOf(b.slots.map(x => isCard(x) ? x : '')), size) };
}
export const listOf = l => (Array.isArray(l) ? l : []).map(tidy).filter((b, i, all) => b && all.findIndex(x => x?.id === b.id) === i);
export const made = () => { try { return listOf(JSON.parse(store.get(KEY))); } catch { return []; } };
// Someone's own lists that fit what was typed, by every word of it: { key, name, n, first }. first: it's asked for by its name, so it leads. lists: [key, name, how many cards, other words for it].
export function ownBy(text, lists) {
  const cut = s => s.normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), said = cut(text); if (said.join('').length < 3) return [];
  return lists.flatMap(([key, name, n, more = '']) => { const w = cut(name), all = [...w, ...cut(more)]; return n && said.every(s => all.some(x => x.startsWith(s))) ? [{ key, name, n, first: !!more || w.every(x => said.includes(x)) }] : []; });
}
export const madeOne = id => made().find(b => b.id === id) ?? null;
// Read again before every change, so two open tabs don't undo each other's. Both say whether it was saved.
export const keepMade = b => { const l = made(), i = l.findIndex(x => x.id === b.id), t = tidy(b); if (!t) return false; if (i < 0) l.unshift(t); else l[i] = t; return store.set(KEY, JSON.stringify(l)); };
export const dropMade = id => store.set(KEY, JSON.stringify(made().filter(b => b.id !== id)));
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => (n % 36).toString(36)).join('');

// ── what the page for putting one together does. Each gives new pockets and leaves the old ones as they were. ──
// A card into a pocket. One that was in this binder already comes from its old pocket, and what was in the new one goes there.
export function put(slots, id, at) { const out = [...slots], was = out.indexOf(id); if (was >= 0) out[was] = out[at]; out[at] = id; return out; }
export const empty = (slots, at) => slots.with ? slots.with(at, '') : slots.map((x, i) => i === at ? '' : x);
// Many cards into the empty pockets from a page on, with more pages where they're needed, and then into those before it. Cards a full binder has no room for stay out, and the page says how many.
export function pour(slots, ids, from, per) {
  const out = [...slots], have = new Set(out); let at = from, n = out.filter(Boolean).length;
  for (const id of new Set(ids)) { if (have.has(id)) continue; if (n >= MOST) break; while (out[at]) at++; if (at >= room(per)) at = out.findIndex(x => !x); out[at] = id; n++; }
  return whole(Array.from(out, x => x ?? ''), sizeOf(per));
}
const sizeOf = per => ({ 1: '1', 4: '2', 9: '3', 16: '4', 25: '5', 36: '6' })[per] ?? Array.from({ length: 9 }, (_, i) => i + 1).flatMap(c => per % c === 0 && per / c < 10 ? [`${c}x${per / c}`] : [])[0];
export const pagesOf = (slots, per) => Array.from({ length: Math.ceil(slots.length / per) }, (_, i) => slots.slice(i * per, i * per + per));
export const addPage = (slots, per, at) => { const p = pagesOf(slots, per); if ((p.length + 1) * per > room(per)) return slots; p.splice(at, 0, Array(per).fill('')); return p.flat(); };
export const dropPage = (slots, per, at) => { const p = pagesOf(slots, per); p.splice(at, 1); return p.length ? p.flat() : Array(per).fill(''); };
export const movePage = (slots, per, at, to) => { const p = pagesOf(slots, per); if (to < 0 || to >= p.length) return slots; p.splice(to, 0, ...p.splice(at, 1)); return p.flat(); };
// Another number of pockets on a page. Every page stays a page of its own where the new ones are as large or larger; smaller ones make two or more of it.
// A large binder can have too many pages for that. Then they follow each other without the empty pockets at their ends, and if that's still too long without any (whole).
function apart(slots, was, now) { const a = perPage(was), b = perPage(now), out = []; for (const p of pagesOf(slots, a)) { let last = p.findLastIndex(Boolean) + 1; for (let i = 0; i < Math.max(1, last); i += b) out.push(...Array.from({ length: b }, (_, j) => p[i + j] ?? '')); } return out; }
export const staysApart = (slots, was, now) => apart(slots, was, now).length <= room(perPage(now));
export function resize(slots, was, now) {
  const out = apart(slots, was, now); return whole(out.length <= room(perPage(now)) ? out : pagesOf(slots, perPage(was)).flatMap(p => p.slice(0, p.findLastIndex(Boolean) + 1)), now);
}

// ── as a link ── #plan=<the pockets>~<size>~<name>. It says nothing else, and stands behind # where no server sees it.
export const linkOf = b => `plan=${ordered(b.slots)}~${b.size}~${encodeURIComponent(b.name)}`;
// cut: the end of it is missing, and maybe some cards with it.
export function fromLink(text) {
  const [code, size, name = ''] = String(text).split('~'), slots = inOrder(code, room(perPage(size ?? '3'))); if (!slots.some(Boolean)) return null;
  return { ...(size === undefined && { cut: true }), ...tidy({ id: 'shared', size: size ?? '3', slots, name: name.replace(/[^\p{L}\p{N}\p{M} &.,!'’()♀♂+:-]/gu, '') }) };
}
// Those from a saved copy that aren't here yet. How many that were, or would be.
export function addMade(l, asking) { const here = made(), more = listOf(l).filter(b => !here.some(x => x.id === b.id)); if (more.length && !asking) store.set(KEY, JSON.stringify([...here, ...more])); return more.length; }
