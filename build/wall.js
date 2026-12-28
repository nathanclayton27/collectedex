// The data of the wall (web/wall.js): one card for each Pokémon, the one the Pokédex binder shows, with the colors it's drawn in until its picture is needed.
// The colors are in site/wall.json, worked out once from the scans. A card that isn't in there gets the color of its type.
const typeOf = c => c.tags?.find(t => /-type$/.test(t))?.slice(0, -5);

// → [{ n, name, slug, gen, type, look, cards, first }] in Pokédex order. cards: how many different ones there are. first: the card, as short as it can be.
export function wallOf({ pockets, first, pokemon, looks = {} }) {
  const types = new Map(), own = new Map(first.map(c => [c.sp[0], c])); // most of its cards say what type a Pokémon is
  for (const c of pockets) { const t = typeOf(c); if (t) for (const id of c.sp ?? []) { const m = types.get(id) ?? types.set(id, {}).get(id); m[t] = (m[t] ?? 0) + 1; } }
  return [...pokemon].sort((a, b) => a.id - b.id).filter(p => own.has(p.id)).map(p => {
    const { id, mark, pid, set, d, img, st, sp } = own.get(p.id), look = looks[pid];
    return { n: p.id, name: p.name, slug: p.slug, gen: p.gen, type: Object.entries(types.get(p.id) ?? { colorless: 1 }).sort((a, b) => b[1] - a[1])[0][0], ...(look && { look }), cards: p.cards, first: { id, ...(mark && mark !== id && { mark }), pid, set, d, img, ...(st && { st }), sp } };
  });
}
