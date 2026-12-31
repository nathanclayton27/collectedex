// What stands on someone's shelf (shelf.js, dock-told.js): their own binders, every set they have a card of, and what they put there by hand. Pins are something else: those are for the front page (app/data.js).
// Kept as "stand", by a binder's key, so what two devices changed goes together (sync.js). false: taken off. A number: its place, the lowest first. [place, look]: put there by hand, so it stays without a card, too; look is how its pages were set.
import { read, store } from './pages.js';

const is = v => !!v && typeof v === 'object' && !Array.isArray(v), place = n => typeof n === 'number' && Number.isFinite(n), hand = x => Array.isArray(x);
const looks = f => Object.fromEntries(Object.entries(is(f) ? f : {}).filter(([k, v]) => ['line', 'form', 'kind', 'era', 'frame', 'size'].includes(k) && v && (v === true || typeof v === 'string' && v.length < 60)));
// Another version of the site or somebody's own tinkering may have left something else there.
export const tidy = v => Object.fromEntries(Object.entries(is(v) ? v : {}).filter(([k, x]) => /^(?!plan=)[a-z]+=./.test(k) && (x === false || place(x) || hand(x) && place(x[0]))).map(([k, x]) => [k, hand(x) ? [x[0], looks(x[1])] : x]));
// Until late in 2026 the pinned binders were the shelf. So for somebody who hasn't changed anything since, they still stand there, in that order.
export const fromPins = pins => Object.fromEntries((Array.isArray(pins) ? pins : []).filter(p => typeof p?.key === 'string' && !/^(made|plan)=/.test(p.key)).map((p, i) => [p.key, [i + 1, looks(p.filter)]]));
const kept = () => { const v = read('stand', null); return is(v) ? v : null; };
export const stand = () => tidy(kept() ?? fromPins(read('pins', [])));
const keep = v => store.set('binder-stand', JSON.stringify(v));
// Before a pin comes or goes: from then on the shelf no longer follows the pins.
export const settle = () => { if (!kept()) keep(stand()); };

// The binders on the shelf from left to right, as [{ key, name, set, look }]: their own ones, then those with a place, then the other sets, most cards first. own: made(). sets: the ones they have cards of, [{ key, name, have }].
export function line(own, sets, v = stand()) {
  const by = new Map(sets.map(s => [s.key, s])), at = k => hand(v[k]) ? v[k][0] : v[k], keys = [...new Set([...by.keys(), ...Object.keys(v).filter(k => hand(v[k]))])].filter(k => !k.startsWith('made=') && v[k] !== false), placed = keys.filter(k => place(at(k))).sort((a, b) => at(a) - at(b)), rest = keys.filter(k => !place(at(k))).sort((a, b) => by.get(b).have - by.get(a).have);
  return [...own.filter(m => m.slots.some(Boolean) && v[`made=${m.id}`] !== false).map(m => ({ key: `made=${m.id}`, name: m.name })), ...[...placed, ...rest].map(k => ({ key: k, name: by.get(k)?.name, set: by.get(k), look: hand(v[k]) ? v[k][1] : undefined }))];
}
// Whether this one stands there. some: whether they have a card of it.
export const stands = (key, some, v = stand()) => v[key] !== false && (hand(v[key]) || key.startsWith('made=') || key.startsWith('set=') && some);
// How it was set when it was put there by hand, or null.
export const lookOf = key => { const x = stand()[key]; return hand(x) ? x[1] : null; };
export const relook = (key, look) => { const v = stand(); if (kept() && hand(v[key])) { v[key] = [v[key][0], looks(look)]; keep(v); } };
// Takes it off. What it returns puts it back just as it was.
export function takeOff(key) { const v = stand(), was = v[key]; v[key] = false; keep(v); return () => { const v = stand(); if (was === undefined) delete v[key]; else v[key] = was; keep(v); }; }
// A set they have cards of stands where it belongs. Anything else comes first, as a new one.
export function putOn(key, some, look) { const v = stand(); if (key.startsWith('made=') || key.startsWith('set=') && some) delete v[key]; else v[key] = [Math.min(1, ...Object.values(v).map(x => hand(x) ? x[0] : x).filter(place)) - 1, looks(look)]; return keep(v); }
// Another order. keys: everything on the shelf but their own binders, in that order. Only as many get a place as it takes, so the other sets still come by how many cards there are.
export function arrange(keys, sets) {
  const v = stand(), by = new Map([...sets].sort((a, b) => b.have - a.have).map((s, i) => [s.key, i])), free = k => !hand(v[k]) && by.has(k); let n = keys.length; while (n > 0 && free(keys[n - 1]) && (n === keys.length || by.get(keys[n - 1]) < by.get(keys[n]))) n--;
  keys.forEach((k, i) => { if (hand(v[k])) v[k] = [i + 1, v[k][1]]; else if (i < n) v[k] = i + 1; else delete v[k]; }); return keep(v);
}
// Another browser's shelf, or a copy of one, joins this one's. What was changed here stays.
export const join = (v, pins) => keep({ ...(is(v) ? tidy(v) : fromPins(pins)), ...stand() });

// For the account. A shared collection's key holds all of its cards: there's no room for that, so it stands on this device only.
const LONG = 200, part = (v, long) => Object.fromEntries(Object.entries(v).filter(([k]) => k.length > LONG === long));
export const sent = () => { if (!kept() && !Object.keys(stand()).length) return null; settle(); return part(stand(), false); };
export const received = v => keep({ ...part(stand(), true), ...tidy(v) });
