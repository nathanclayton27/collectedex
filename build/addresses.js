// TCGplayer renames a set now and then, and a set's address on the site comes from its name. The old addresses are remembered, so links and saved lists keep working.
import path from 'node:path';
import { CODE } from './catalog.js';
import { load, save } from './net.js';

// sets: from buildSets. online: the list on the site itself, for when the cache is gone. Adds was: [older addresses] to the sets that have any.
export function keepAddresses({ sets, dir, online = [] }) {
  const file = path.join(dir, 'addresses.json'), book = load(file) ?? Object.fromEntries(online.map(s => [s.groups[0], [...s.was ?? [], s.slug]])), taken = new Set(sets.map(s => s.slug));
  for (const s of sets) {
    const all = book[s.groups[0]] = [...(book[s.groups[0]] ?? []).filter(x => x !== s.slug), s.slug], was = all.filter(x => !taken.has(x));
    if (was.length) s.was = was;
  }
  save(file, book);
  return sets;
}

// A card's id ends with its printing, and what people have marked is saved by id. TCGplayer lists a printing only while somebody sells it: a card that's sold out would get another id, and one printing of several would vanish, both with the mark in someone's collection.
// So every printing the site has ever shown stays (cache/printings.json, '' for a card shown before its printing was known). One that was never made goes into site/not-printed.json.
// ids: those on the site, if there's no such list yet or the saved data is gone. known: site/known-printings.json, from before the list. → { product: [printings] }, for catalog.js
const NAMES = new Map(Object.entries(CODE).map(([name, code]) => [code, name])).set('', ''), book = dir => path.join(dir, 'printings.json');
const note = (kept, ids) => { for (const id of ids) { const [pid, code = ''] = id.split('-'), name = NAMES.get(code); if (name !== undefined && !kept[pid]?.includes(name)) (kept[pid] ??= []).push(name); } return kept; };
export const isNew = dir => load(book(dir))?.v !== 2;
export function keepPrintings({ dir, ids, known }) {
  const kept = note((isNew(dir) ? null : load(book(dir)).of) ?? {}, ids ?? []), out = { ...known }; save(book(dir), { v: 2, of: kept });
  for (const [pid, list] of Object.entries(kept)) { const all = [...new Set([...list.filter(Boolean), ...known[pid] ?? []])]; if (all.length) out[pid] = all; }
  return out;
}
// After a build that's fine. → once: products the site has shown without a printing, for a build that has lost its cache. moved: their id then → the one of their first printing now, for web/moved.js.
export function rememberPrintings({ dir, pockets }) {
  const kept = note(load(book(dir))?.of ?? {}, pockets.map(c => c.id)), first = new Map(); save(book(dir), { v: 2, of: kept });
  for (const c of pockets) if (c.id.includes('-') && !(first.get(c.pid)?.vo <= c.vo)) first.set(c.pid, c);
  const once = Object.keys(kept).filter(pid => kept[pid].includes('')).map(Number);
  return { once, moved: Object.fromEntries(once.filter(pid => first.has(pid)).map(pid => [pid, first.get(pid).id])) };
}

// "set=old-name" or "set=old-name&kind=gold" → the same with the set's address of today.
export function renamer(sets) {
  const now = new Map(sets.flatMap(s => (s.was ?? []).map(old => [`set=${old}`, `set=${s.slug}`])));
  return key => key.split('&').map(part => now.get(part) ?? part).join('&');
}
