// The series of sets. A new one starts by itself: when TCGplayer lists "WW01: Winds & Waves", every set with WW in front of its name belongs to a series of that name.
import { setName } from './catalog.js';

const KNOWN = { SWSH: 'sword-shield', SV: 'scarlet-violet', SVE: 'scarlet-violet', ME: 'mega-evolution', MEE: 'mega-evolution' };
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const prefix = name => name.match(/^([A-Z]{2,5})\d*: /)?.[1];

// Adds the new ones to the list in tags.js. → group → its series, or undefined if its name doesn't say.
export function addEras(groups, eras) {
  const codes = new Map(Object.entries(KNOWN)), first = groups.filter(g => /^[A-Z]{2,5}0?1: /.test(g.name) && !codes.has(prefix(g.name)) && !g.undated);
  // The shortest name is the set's own; "… Trainer Gallery" is out on the same day.
  for (const g of first.sort((a, b) => a.date.localeCompare(b.date) || a.name.length - b.name.length)) {
    const from = +g.date.slice(0, 7).replace('-', ''), name = setName(g.name).replace(/ Base Set$/, '').replace(/ and (?=[A-Z])/g, ' & '), code = prefix(g.name);
    if (!slug(name) || !(from > eras.at(-1).from)) continue;
    if (!eras.some(e => e.slug === slug(name))) eras.push({ from, name, words: code.toLowerCase(), slug: slug(name) });
    codes.set(code, slug(name)); codes.set(`${code}E`, slug(name));
  }
  return g => codes.get(prefix(g.name));
}
