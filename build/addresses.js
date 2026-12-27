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

// A card's id ends with its printing, and what people have marked is saved by id. A build without saved prices can't know the printing of a card that nobody has for sale today,
// so it's taken from the site. ids: those on the site, if the saved data is gone. products: today's prices. known: site/known-printings.json. → { product: [printings] }, for catalog.js
export function keepPrintings({ dir, ids, products, known }) {
  const file = path.join(dir, 'printings.json'), names = new Map(Object.entries(CODE).map(([name, code]) => [code, name])), kept = load(file) ?? {}, out = { ...known };
  for (const id of ids ?? []) { const [pid, code] = id.split('-'); if (names.has(code) && !products.has(+pid)) kept[pid] = [...new Set([...kept[pid] ?? [], names.get(code)])]; }
  if (ids) save(file, kept);
  for (const [pid, list] of Object.entries(kept)) if (!products.has(+pid)) out[pid] = [...new Set([...list, ...known[pid] ?? []])];
  return out;
}

// "set=old-name" or "set=old-name&kind=gold" → the same with the set's address of today.
export function renamer(sets) {
  const now = new Map(sets.flatMap(s => (s.was ?? []).map(old => [`set=${old}`, `set=${s.slug}`])));
  return key => key.split('&').map(part => now.get(part) ?? part).join('&');
}
