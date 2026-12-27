// Pokémon that came out after site/species.json was made. PokéAPI is asked only when a card turns up whose Pokémon isn't in the list.
import path from 'node:path';
import { readName, speciesFinder } from './catalog.js';
import { askJson, DAY, load, save } from './net.js';

const API = 'https://pokeapi.co/api/v2', POKEMON = /^(Psychic|Water|Grass|Colorless|Fighting|Lightning|Fire|Darkness|Metal|Dragon|Fairy)( |$)(?!.*Energy)/;
const OLD = new Set(['Nidoran', 'Buried Fossil']); // no Pokémon by that name, and there never will be
const idIn = url => +url?.match(/\/(\d+)\/?$/)?.[1] || null;

// Titles of Pokémon cards in which no known Pokémon is named.
export function strangers(groups, species) {
  const find = speciesFinder(species), out = new Set();
  for (const g of groups) for (const p of g.products) if (p.ext.Number && +p.ext.HP > 0 && POKEMON.test(p.ext['Card Type'] ?? '')) { const { base } = readName(p.name); if (!OLD.has(base) && !find(base).length) out.add(base); }
  return [...out];
}

// Evolutions first to last: [{ id, name }] with what each comes from. A new baby can stand in front of a Pokémon that's been there for years.
function links(chain, from = null, out = []) { const id = idIn(chain?.species?.url); if (id) { out.push([id, from]); for (const next of chain.evolves_to ?? []) links(next, id, out); } return out; }

export async function loadSpecies({ species, groups, dir, url = API, log = console.log }) {
  const file = path.join(dir, 'species.json'), book = load(file) ?? { asked: null, titles: [], news: [] };
  const all = () => { const m = new Map(species.map(s => [s.id, s])); for (const s of book.news) m.set(s.id, { ...m.get(s.id), ...s }); return [...m.values()].sort((a, b) => a.id - b.id); };
  const open = strangers(groups, all());
  // Titles that are still unknown are asked about again after a week: the games' new Pokémon can be on cards before PokéAPI has them.
  if (!open.length || (book.asked && open.every(t => book.titles.includes(t)) && Date.now() - Date.parse(book.asked) < 7 * DAY)) return all();
  try {
    const last = all().at(-1).id, { results } = await askJson(`${url}/pokemon-species?limit=500&offset=${last}`, { pause: 300 });
    for (const { url: address } of results.filter(r => idIn(r.url) > last).sort((a, b) => idIn(a.url) - idIn(b.url))) {
      const s = await askJson(`${url}/pokemon-species/${idIn(address)}/`, { pause: 300 }), name = s.names?.find(n => n.language?.name === 'en')?.name, from = idIn(s.evolves_from_species?.url);
      if (!s.id || !name || !/^[a-z0-9-]+$/.test(s.name)) continue;
      const rank = s.is_mythical ? 'mythical' : s.is_legendary ? 'legendary' : s.is_baby ? 'baby' : null;
      book.news.push({ id: s.id, slug: s.name, name, gen: idIn(s.generation?.url), ...(from && { from }), ...(rank && { rank }), chain: idIn(s.evolution_chain?.url) });
    }
    // A new generation comes from a new region. Without its name there's its number.
    for (const gen of new Set(book.news.filter(s => s.slug && !s.region && s.gen > 9).map(s => s.gen))) {
      const region = (await askJson(`${url}/generation/${gen}/`, { pause: 300 }).catch(() => null))?.main_region?.name;
      if (region && /^[a-z][a-z -]+$/.test(region)) for (const s of book.news) if (s.gen === gen) s.region = region.replace(/(^|[ -])[a-z]/g, x => x.toUpperCase());
    }
    // Every line of evolution has a number of its own, which its list is filed under.
    const lines = Map.groupBy(book.news.filter(s => s.chain && !s.line), s => s.chain);
    for (const [chain, mine] of lines) {
      const steps = links((await askJson(`${url}/evolution-chain/${chain}/`, { pause: 300 })).chain), known = new Map(all().map(s => [s.id, s]));
      const line = steps.map(([id]) => known.get(id)?.line).find(Boolean) ?? Math.max(...all().map(s => s.line ?? 0)) + 1;
      for (const s of mine) s.line = line;
      for (const [id, from] of steps) if (from && known.has(id) && !known.get(id).from && !mine.some(s => s.id === id)) book.news.push({ id, from });
    }
    // Without its line a Pokémon can't be shown; it's tried again.
    book.news = book.news.filter(s => s.line || !s.slug).map(({ chain, ...s }) => s);
    Object.assign(book, { asked: new Date().toISOString(), titles: open });
    save(file, book);
    log(`new Pokémon: ${book.news.filter(s => s.slug).map(s => s.name).join(', ') || 'none'}; still unknown: ${strangers(groups, all()).join(', ') || 'none'}`);
  } catch (e) { log(`new Pokémon: ${e.message}`); }
  return all().filter(s => s.slug && s.line);
}
