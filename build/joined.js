// Cards whose pictures go on across their edges: which ones belong together and where each piece goes. The places are in site/joined.json:
//   art: width and height of the whole picture, in card widths. at: the middle of a piece, its width and how far it's turned. crop: the part of the scan that has the picture.
//   x, y, turn, cols, rows: the same cards laid out whole.
// Marks the pockets (join: the number of their picture) and gives the page what it needs to draw it. Two halves of one card have the same name, and so do the four pieces of a V-UNION: the first one is marked too (pairStart: how many rows they take), so they lie together in a binder (calc.js).
export function joinPictures({ groups, pockets, sets }) {
  const byPid = Map.groupBy(pockets, p => p.pid), real = sets.filter(s => !s.mixed), home = new Map(real.flatMap(s => s.groups.map(g => [g, s.slug]))), named = new Map(real.map(s => [s.name, s.slug])), out = [];
  for (const { name, cols, rows, art, cards } of groups) {
    // Reprints and special versions share a place. The page shows the one it was opened from.
    const places = new Map();
    for (const { pid, ...place } of cards) {
      const c = byPid.get(pid)?.find(p => p.img), k = `${place.x},${place.y}`; if (!c) continue;
      if (!places.has(k)) places.set(k, { x: place.x, y: place.y, all: [] });
      places.get(k).all.push({ pid, name: c.name.replace(/ [A-Z-]{0,5}\d+[a-zA-Z]?$/, ''), no: c.no ?? '', set: c.set, in: home.get(c.gid) ?? named.get(c.set), img: c.img, turn: place.turn, crop: place.crop, at: place.at });
    }
    // A picture with a hole where one of its cards has no scan isn't shown.
    const wanted = new Set(cards.map(c => `${c.x},${c.y}`)); if (places.size < wanted.size || places.size < 2) continue;
    const one = new Set([...places.values()].flatMap(p => p.all.map(c => c.name))).size === 1, rowsOf = !one ? 0 : places.size === 2 ? 1 : cols === 2 && rows === 2 ? 2 : 0;
    for (const { pid, x, y } of cards) for (const p of byPid.get(pid) ?? []) { p.join = out.length; if (rowsOf && !x && !y) p.pairStart = rowsOf; }
    out.push({ name, cols, rows, art, places: [...places.values()] });
  }
  return out;
}
