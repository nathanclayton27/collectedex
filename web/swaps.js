// What a trade is: as a short link for the other phone, agreed but not traded yet (pending), and in someone's collection. Nothing here needs a page (test/swap.test.js); what one sees of it is in swap.js.
// Setting up a trade changes nothing. Only when someone says that it happened in person do their cards change: in one go or not at all, once per trade, and what changed is kept for Undo.
import { have, putSince, since, store, wish } from './pages.js';
import { copies, MANY, putCopies } from './copies.js';
import { nowOf } from './moved.js';
import { CODES } from './share.js';

export const MOST = 60; // cards on each side of the table
export const RICH = 9_999_900; // the most money on top, in cents
export const CONDITIONS = [['NM', 'Near Mint'], ['LP', 'Lightly Played'], ['MP', 'Moderately Played'], ['HP', 'Heavily Played'], ['DM', 'Damaged']];
const WEAR = ['', ...CONDITIONS.map(c => c[0])], FORM = 1; // FORM: the version of the link
export const condition = k => CONDITIONS.find(c => c[0] === k)?.[1] ?? '';

// A name is plain text on one line, also from a link that anyone can write: no signs that turn the text around, no towers of accents, and none without a letter.
export const nameOf = s => { const n = [...String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N}\p{M} &.'’-]/gu, '').replace(/(\p{M})\p{M}+/gu, '$1').trim()].slice(0, 24).join('').trim(); return /[\p{L}\p{N}]/u.test(n) ? n : ''; };
export const whose = n => `${n}${/s$/i.test(n) ? '’' : '’s'}`;

// ── as a link ── #swap=<all of it in one word>: version, a check sum, money, the cards of both sides, a name, and the trade's own number. Behind #, where no server sees it.
// Each card is TCGplayer's product × 8 + printing (as in share.js), × 6 + condition, and only the steps between them are written, seven bits at a time. Another copy of the same card is a step of 0.
// The check sum notices a link that lost something on its way: half a trade must never get into someone's collection.
const word = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), bytesOf = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const check = bytes => { let h = 2166136261; for (const b of bytes) h = Math.imul(h ^ b, 16777619); h ^= h >>> 15; return [h >>> 16 & 255, h >>> 8 & 255, h & 255]; };
export const keyOf = ({ id, wear = '' }) => { const [, pid, form = ''] = id.match(/^(\d{1,8})(?:-(\w+))?$/) ?? [], code = CODES.indexOf(form); return pid && code >= 0 ? (pid * 8 + code) * 6 + Math.max(0, WEAR.indexOf(wear)) : null; };
export const cardOf = key => { const n = Math.floor(key / 6), form = CODES[n % 8]; return { id: nowOf([`${Math.floor(n / 8)}${form && `-${form}`}`])[0], wear: WEAR[key % 6] }; };
export const canSend = id => keyOf({ id }) !== null;
export const newId = () => word(crypto.getRandomValues(new Uint8Array(6)));

// give and get: [{ id, wear }], as whoever made the trade sees it. money: cents they put on top.
export function pack({ id, give, get, money = 0, name = '' }) {
  const out = [], put = n => { while (n > 127) { out.push(n % 128 + 128); n = Math.floor(n / 128); } out.push(n); }, side = l => { const keys = l.map(keyOf); if (keys.includes(null)) throw new Error('A card without a number'); put(keys.length); let last = 0; for (const k of keys.sort((a, b) => a - b)) { put(k - last); last = k; } };
  put(money); side(give); side(get); const said = new TextEncoder().encode(nameOf(name)); put(said.length); out.push(...said, ...bytesOf(id)); return word([FORM, ...check([FORM, ...out]), ...out]);
}
// A trade with a number of its own, and its link. The last sign is a letter or a digit: some programs leave out others at the end of a link.
export function seal(trade) { for (;;) { const id = newId(), code = pack({ ...trade, id }); if (/[A-Za-z0-9]$/.test(code)) return { ...trade, id, code }; } }
// What's in a link: a trade, { newer: true } for one this page is too old for, or null when it's broken.
export function unpack(text) {
  let code = String(text).match(/^#?swap=([\w-]+)/)?.[1] ?? '';
  for (let i = 0; i < 4 && code; i++, code = code.slice(0, -1)) { const t = open(code); if (t) return t; if (!/[_-]$/.test(code)) break; } // a chat's own marks may have stuck to the end
  return null;
}
function open(code) {
  if (code.length > 4000) return null; let b; try { b = bytesOf(code); } catch { return null; } if (b.length < 16) return null; const sum = check([b[0], ...b.slice(4)]); if (sum.some((x, i) => x !== b[i + 1])) return null; if (b[0] !== FORM) return { newer: true };
  let at = 4; const num = most => { let n = 0, by = 1; for (;;) { if (at >= b.length) throw 0; const x = b[at++]; n += x % 128 * by; if (n > most) throw 0; if (x < 128) return n; by *= 128; if (by > 2 ** 49) throw 0; } };
  const side = () => { const n = num(MOST), l = []; let key = 0; for (let i = 0; i < n; i++) { key += num(1e10); if (key < 48 || key >= 48e8) throw 0; l.push(cardOf(key)); } return l; };
  try { const money = num(RICH), give = side(), get = side(), n = num(120), said = b.slice(at, at + n); at += n; if (b.length !== at + 6 || !give.length && !get.length) return null; return { id: word(b.slice(at)), code, give, get, money, name: nameOf(new TextDecoder('utf-8', { fatal: true }).decode(said)) }; } catch { return null; }
}
// The same trade from the other side of the table.
export const turned = t => ({ ...t, give: t.get, get: t.give, money: -t.money });

// ── the table ── What lies on it: { c: card, wear, side: 'me' or 'sam' (whoever it is) }. money: cents, above zero when I put it on top, below when they do.
// Money on top, to the cent: the site's own way to write prices leaves cents out from $1,000.
export const exact = n => `$${(n / 100).toLocaleString('en-US', { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const cents = c => Math.round((c.price ?? 0) * 100);
export const Table = class {
  constructor() { this.clear(); }
  clear() { this.on = { me: [], sam: [] }; this.money = 0; }
  put(side, c, wear = '') { const it = { c, wear, side }; this.on[side].push(it); return it; }
  take(it) { const l = this.on[it.side], i = l.indexOf(it); if (i >= 0) l.splice(i, 1); return i >= 0; }
  count(side, id) { return this.on[side].filter(x => x.c.id === id).length; }
  last(side, id) { return this.on[side].findLast(x => x.c.id === id); }
  sum(side) { return this.on[side].reduce((n, x) => n + cents(x.c), 0) + Math.max(0, side === 'me' ? this.money : -this.money); }
  get bare() { return !this.on.me.length && !this.on.sam.length; }
  // In words: how far apart the two sums are, and nothing about whether that's right. usd: how the site writes money.
  apart(usd) { const a = this.sum('me'), b = this.sum('sam'), d = a - b; return !a && !b ? '' : d ? `You give ${usd(Math.abs(d) / 100)} ${d > 0 ? 'more' : 'less'} than you get` : 'The same on both sides'; }
};
// How a pile of n cards lies in a box of w by h: one row as long as each card can be seen and hit, then more rows, and at last a row that slides sideways. least: how much of a card has to show.
export function arrange(n, w, h, least, gap = 8) {
  let last; for (let rows = 1; rows <= 4; rows++) {
    const ch = (h - (rows - 1) * gap) / rows; if (last && ch < Math.max(50, least * 88 / 63)) break; const cw = ch * 63 / 88, per = Math.ceil(n / rows), step = per < 2 ? 0 : Math.min(cw + gap, (w - cw) / (per - 1)); last = { rows, per, cw, ch, step, gap, long: false }; if (per < 2 || step >= Math.min(least, cw + gap)) return last;
  }
  return { ...last, step: Math.min(least, last.cw + gap), long: true };
}
export const listed = (names, most = 4) => { const n = names.length > most ? [...names.slice(0, most - 1), `${names.length - most + 1} more`] : names; return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };
// How many different cards of a set someone has. all: its cards, has(card): whether they have that version. Prize and staff cards only count for whoever has one, as in the binders.
export function inSet(all, has) { const m = new Map(); for (const c of all) { const got = has(c); if (!got && c.tags?.includes('prize')) continue; m.set(c.grp, m.get(c.grp) || got); } return { have: [...m.values()].filter(Boolean).length, of: m.size }; }

// ── what's been traded ── In this browser: the last ones with everything that changed ("binder-swaps"; for each card: how many more or fewer, since when it was there, whether it was wished for, how many there were then), and the numbers of many more ("binder-swapped": { number: day, below zero for a trade one made oneself }).
// The numbers are in the account too (account.js), so a trade isn't taken over again on someone's other phone.
const KEY = 'binder-swaps', DONE = 'binder-swapped', KEEP = 24, OLD = 500, KNOW = 30; // with Undo; without it, in this browser; in the account, which has little room for settings
const isId = x => /^[\w-]{8}$/.test(x), parsed = k => { try { return JSON.parse(store.get(k)); } catch { return null; } };
export const daysDone = o => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([id, d]) => isId(id) && Number.isInteger(d) && d));
export const kept = () => { const l = parsed(KEY); return (Array.isArray(l) ? l : []).filter(r => r && isId(r.id) && (r.old || Array.isArray(r.change) && typeof r.code === 'string')); };
export const recordOf = id => kept().find(r => r.id === id) ?? null;
// A trade one made and called off (off) is remembered too: its link would offer one's own cards from the other side of the table.
export const tookBack = id => !!recordOf(id)?.off;
// 'made', 'took' or null
export const doneAs = id => { const r = recordOf(id), d = daysDone(parsed(DONE))[id]; return r?.off ? null : r ? r.side === 'made' ? 'made' : 'took' : d ? d < 0 ? 'made' : 'took' : null; };
// Something more to know about one of them, for when the page is opened again.
export const note = (id, more) => { const l = kept(), r = l.find(x => x.id === id); if (r) { Object.assign(r, more); store.set(KEY, JSON.stringify(l), false); } };
// What came from someone's list already, by card: their link still has it in it.
export const tookFrom = list => { const n = new Map(); for (const r of kept()) if (list && r.list === list) for (const x of unpack(`swap=${r.code}`)?.get ?? []) n.set(x.id, (n.get(x.id) ?? 0) + 1); return n; };

// ── agreed, not traded yet ── "binder-pending": { number: [1 for whoever made it or 0 for whoever got it, day, the trade's word as in its link, who the other one is, their list] }. It goes with the account (account.js).
// A sixth thing in it says whether whoever made it has sent it to the other one: 0 not yet, 1 yes, 2 not yet, and it takes the place of one they may have. Without it nobody knows: the trade is from before December 29, 2026, or it was set up on another device.
const PEND = 'binder-pending', ROOM = 2200; // bytes: about 24 trades of a few cards, or 6 of thirty for thirty. More would take the account's room for everything else (settings_fit), so then one has to be finished first.
const sound = o => Object.fromEntries(Object.entries(object(o)).filter(([id, v]) => isId(id) && Array.isArray(v) && Number.isInteger(v[1]) && typeof v[2] === 'string')), agreed = () => sound(parsed(PEND));
const object = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;
const deal = ([id, [made, day, code, who, list, sent]]) => { const t = unpack(`swap=${code}`); return t?.id === id ? { id, code, day, side: made ? 'made' : 'took', who: typeof who === 'string' && nameOf(who) || (made ? '' : t.name), list: typeof list === 'string' ? list : '', sent: made ? typeof sent === 'number' ? sent === 1 : null : true, anew: sent === 2, trade: made ? t : turned(t) } : null; };
// The latest first. trade: as this person sees it. One that's done already, here or on another device, is none anymore.
export const pendings = () => Object.entries(agreed()).filter(([id]) => !doneAs(id)).map(deal).filter(Boolean).sort((a, b) => b.day - a.day);
export const pendingOf = id => pendings().find(p => p.id === id) ?? null;
// Which of one's own cards are promised, how many and to whom: Map of { n, who }. And what's on its way from someone's list. but: a trade that doesn't count, because it's being changed.
const tally = (l, side) => { const m = new Map(); for (const p of l) for (const x of p.trade[side]) { const h = m.get(x.id) ?? { n: 0, who: p.who }; h.n++; m.set(x.id, h); } return m; };
export const promised = (but = '') => tally(pendings().filter(p => p.id !== but), 'give');
export const coming = (list, but = '') => tally(pendings().filter(p => list && p.list === list && p.id !== but), 'get');

export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const plain = id => ({ id, pid: id.split('-')[0] }), clamp = (n, a, b) => Math.min(b, Math.max(a, n));
// One at a time, also across tabs.
export const alone = job => globalThis.navigator?.locks ? navigator.locks.request('binder-swap', job) : Promise.resolve(job());
// How many of a card someone has, right now. One saved before it had a printing counts under its product.
const counter = () => { have.list(); const n = copies(); return c => have.has(c) ? n[c.id] ?? n[c.pid] ?? 1 : 0; };
const KEYS = ['binder-have', 'binder-copies', 'binder-since', 'binder-wish'], stuck = () => KEYS.some(k => store.held(k));

// Writes how many there are now of each card. list: [{ id, to, day }], day: since when a card that comes in is here, 0 for not known. wants: { id: true } back on the wish list, false off it.
function write(list, wants = new Map()) {
  const count = counter(), into = [], out = [], own = { ...copies() }, days = since();
  for (const x of list) { const c = plain(x.id), n = count(c); if (x.to && !n) into.push(c); if (!x.to && n) out.push(c); delete own[c.pid]; if (x.to > 1) own[x.id] = x.to; else delete own[x.id]; }
  if (into.length) have.markAll(into, true); if (out.length) have.markAll(out, false); putCopies(own);
  for (const c of out) { delete days[c.id]; delete days[c.pid]; } for (const c of into) { const d = list.find(x => x.id === c.id).day; if (d) days[c.id] = d; else delete days[c.id]; } putSince(days, true);
  const on = [...wants].filter(w => w[1]).map(w => plain(w[0])), off = [...wants].filter(w => !w[1]).map(w => plain(w[0])); if (on.length) wish.markAll(on, true); if (off.length) wish.markAll(off, false);
}
const picture = () => ({ cards: have.list(), n: { ...copies() }, days: since(), wants: wish.list() });
function putBack(p) { have.replace(p.cards); putCopies(p.n); putSince(p.days, true); wish.replace(p.wants); }

const off = (id, day) => ({ id, side: 'made', day, old: 1, off: 1 }), unmarked = id => store.set(KEY, JSON.stringify(kept().filter(r => r.id !== id || !r.off)), false);
// What's there of the notes, for when the browser has no room for the new ones: then all of it stays as it was.
const keep = (...keys) => { const was = keys.map(k => [k, store.get(k)]); return () => { for (const [k, v] of was) store.set(k, v ?? (k === KEY ? '[]' : '{}'), false); }; };

// Sets up a trade: { ok: it } or { no: why }. Nothing in the collection changes. trade: as this person sees it. side: 'made' at one's own table, or 'took' from someone's link. instead: the number of the trade it takes the place of.
//   gone: a card isn't free anymore, because another tab was faster. One of each stays, unless it was put there as the only one (only: true). many: there's no room for another one. full: the browser saves nothing. done: it has been traded before.
//   Whoever gets a trade isn't asked for that: they may never have marked the card they give.
// known: false for one's own trade on another device, which may not know the cards at all.
// list, stock: which list the cards one gets are from, and how many of each are in it.
export const setUp = (trade, { side, list = '', stock = null, who = '', instead = '', known = true }) => alone(() => {
  if (doneAs(trade.id)) return { no: 'done' }; const o = agreed(); if (o[trade.id]) return { ok: pendingOf(trade.id) };
  if (side === 'made' && known) { const count = counter(), only = new Set(trade.give.filter(x => x.only).map(x => x.id)), n = l => { const m = new Map(); for (const x of l) m.set(x.id, (m.get(x.id) ?? 0) + 1); return m; }, mine = promised(instead), way = coming(list, instead), took = tookFrom(list); if ([...n(trade.give)].some(([id, k]) => count(plain(id)) - (mine.get(id)?.n ?? 0) < k + (only.has(id) ? 0 : 1)) || stock && [...n(trade.get)].some(([id, k]) => k + (took.get(id) ?? 0) + (way.get(id)?.n ?? 0) > (stock.get(id) ?? 0))) return { no: 'gone' }; }
  const next = { [trade.id]: [side === 'made' ? 1 : 0, today(), trade.code, nameOf(who), list, ...(side === 'made' && known ? [o[instead] && o[instead][5] !== 0 ? 2 : 0] : [])], ...Object.fromEntries(Object.entries(o).filter(([id]) => id !== instead && !doneAs(id))) }; if (bytes(next) > ROOM && bytes(next) > bytes(o)) return { no: 'many' };
  const back = keep(PEND, KEY); if (!store.set(PEND, JSON.stringify(next), false)) { back(); return { no: 'full' }; } if (recordOf(trade.id)?.off) unmarked(trade.id); if (o[instead]?.[0]) store.set(KEY, JSON.stringify([off(instead, today()), ...kept()]), false); return { ok: pendingOf(trade.id) };
});
// The other one has it now, as far as this side can tell: it went out as a message, or they read the code.
export const sent = id => alone(() => { const o = agreed(), v = o[id]; if (!v?.[0] || v[5] === 1) return !!v; while (v.length < 5) v.push(''); v[5] = 1; return store.set(PEND, JSON.stringify(o)); });
// It's off: nothing has changed, and nothing will. Returns what brings it back (undrop).
export const drop = id => alone(() => { const o = agreed(), was = o[id]; if (!was) return null; delete o[id]; if (was[0]) store.set(KEY, JSON.stringify([off(id, today()), ...kept().filter(r => r.id !== id)]), false); store.set(PEND, JSON.stringify(o)); return { id, was }; });
export const undrop = ({ id, was }) => alone(() => { if (doneAs(id)) return; unmarked(id); store.set(PEND, JSON.stringify({ [id]: was, ...agreed() })); });

// From a saved copy (collection.js): the pending trades that aren't known here, not even as done or called off, and the conditions of cards that have none here. Returns how many trades there's no room for.
export const bring = ({ pending, wear }) => alone(() => {
  const o = agreed(), next = { ...o }; let left = 0; for (const [id, v] of Object.entries(sound(pending))) { if (next[id] || doneAs(id) || tookBack(id) || !deal([id, v])) continue; if (bytes({ ...next, [id]: v }) > ROOM) left++; else next[id] = v; }
  if (Object.keys(next).length > Object.keys(o).length) store.set(PEND, JSON.stringify(next)); const mine = wears(), more = { ...tidyWear(wear), ...mine }; if (Object.keys(more).length > Object.keys(mine).length) store.set(WORN, JSON.stringify(more)); return left;
});

// It happened: takes the trade into the collection. { ok: record } or { no: why }.
//   off: it isn't pending anymore. done: it's in there already. missing: cards one gave that aren't in the collection (gone: which), unless anyway. full: the browser saves nothing.
export const confirm = (id, { anyway = false } = {}) => alone(() => {
  if (doneAs(id)) return { no: 'done' }; const p = pendingOf(id); if (!p) return { no: 'off' };
  const { trade } = p, count = counter(), net = new Map(), given = new Map(), more = (m, id, by) => m.set(id, (m.get(id) ?? 0) + by);
  for (const x of trade.give) { more(net, x.id, -1); more(given, x.id, 1); } for (const x of trade.get) more(net, x.id, 1);
  const gone = [...given].filter(([id, n]) => count(plain(id)) < n).map(x => x[0]); if (gone.length && !anyway) return { no: 'missing', gone };
  const days = since(), day = today(), change = [], wants = new Map(); wish.list();
  for (const [id, by] of net) { const c = plain(id), n = count(c), to = clamp(n + by, 0, MANY), wished = by > 0 && wish.has(c); if (wished) wants.set(id, false); if (to !== n || wished) change.push([id, to - n, n ? days[id] ?? days[c.pid] ?? 0 : 0, wished ? 1 : 0, to]); }
  // First what's needed to take it back, then the cards, and at last it isn't pending anymore. If the browser has no room for one of them, all of it stays as it was.
  const before = picture(), back = keep(KEY, DONE), record = { id, code: p.code, side: p.side, day, set: p.day, change, ...(p.list && { list: p.list }), ...(p.who && { who: p.who }), ...(p.side === 'made' && p.sent !== null && { sent: p.sent ? 1 : p.anew ? 2 : 0 }) };
  if (!store.set(KEY, JSON.stringify([record, ...kept().filter(r => r.id !== id)].slice(0, OLD).map((r, i) => i < KEEP || r.old ? r : { id: r.id, side: r.side, day: r.day, old: 1 })), false) || !store.set(DONE, JSON.stringify(newest({ ...daysDone(parsed(DONE)), [id]: p.side === 'made' ? -day : day }, id)), false)) { back(); return { no: 'full' }; }
  if (stuck()) { back(); return { no: 'full' }; }
  write(change.map(([id, by]) => ({ id, to: count(plain(id)) + by, day })), wants); if (stuck()) { putBack(before); back(); return { no: 'full' }; }
  const o = agreed(); delete o[id]; store.set(PEND, JSON.stringify(o)); return { ok: record };
});
const newest = (o, id) => { const l = Object.entries(o); return l.length <= KNOW ? o : Object.fromEntries(l.sort((a, b) => (b[0] === id) - (a[0] === id) || Math.abs(b[1]) - Math.abs(a[1])).slice(0, KNOW)); };

// Takes it back: what came in goes, what went comes back, with the day it had. Only what this trade changed, so cards marked since then stay. The trade itself is pending again. Whether there was anything to take back.
export const undo = id => alone(() => {
  const r = recordOf(id); if (!r || r.old) return false; const count = counter(), wants = new Map(), list = r.change.filter(x => Array.isArray(x) && /^\d+(-\w{1,3})?$/.test(x[0]) && Number.isInteger(x[1])).map(([id, by, day, wished]) => { const to = clamp(count(plain(id)) - by, 0, MANY); if (wished && !to) wants.set(id, true); return { id, to, day }; });
  write(list, wants); store.set(KEY, JSON.stringify(kept().filter(x => x.id !== id)), false); store.set(PEND, JSON.stringify({ [id]: [r.side === 'made' ? 1 : 0, r.set ?? r.day, r.code, r.who ?? '', r.list ?? '', ...(r.sent == null ? [] : [r.sent])], ...agreed() })); const o = daysDone(parsed(DONE)); delete o[id]; store.set(DONE, JSON.stringify(o)); return true;
});

// The condition of one's spares: { "<card>": "LP" }, in this browser under "binder-wear".
const WORN = 'binder-wear', tidyWear = o => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([id, k]) => /^\d+(-\w{1,3})?$/.test(id) && k && WEAR.includes(k)));
export const wears = () => tidyWear(parsed(WORN));
export const setWear = (id, k) => { const o = wears(); if (k) o[id] = k; else delete o[id]; store.set(WORN, JSON.stringify(o)); };
