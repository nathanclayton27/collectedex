// What scanning knows of the cards (data/scan/cards.json, made by build/scan.js): for each picture its card, the file that card is in, and the other cards with the same drawing.
// The page, its worker and the build use it, so it has nothing of a page in it.
export const HOSTS = ['https://assets.tcgdex.net/en/', 'https://images.pokemontcg.io/', 'https://images.scrydex.com/pokemon/'];
export const srcOf = code => HOSTS[+code[0]] + code.slice(1); // a picture's address, as the catalog has it
export const ENERGY = /^(Basic )?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy\b/; // they look alike in every set, so which one it is always gets asked
export const cardsOf = L => ({
  twins: i => L.twins[i] ?? [],
  equal: (a, b) => a === b || L.name[a] === L.name[b] && L.set[a] === L.set[b] && L.no[a] === L.no[b], // some cards have several pictures (1st Edition, patterns)
  card: i => ({ i, id: L.first[i], file: L.files[L.where[i]], name: L.name[i], set: L.sets[L.set[i]], no: L.no[i], src: srcOf(L.img[i]) }),
  name: i => L.name[i],
  energy: i => ENERGY.test(L.name[i]),
  // Which of these it is when nobody says: the cheapest today, as that's the one there's most of (cents, by build/scan.js). A basic Energy: of its type the one that looks most like it. l: [{ i, score }], the likeliest first
  usual(l) {
    const type = i => ENERGY.exec(L.name[i])?.[2], energy = type(l[0].i), best = (l, f) => l.reduce((a, x) => f(x) > f(a) ? x : a).i;
    return energy ? best(l.filter(x => type(x.i) === energy), x => x.score ?? 0) : best(l, x => -(L.cents?.[x.i] || Infinity));
  },
});
