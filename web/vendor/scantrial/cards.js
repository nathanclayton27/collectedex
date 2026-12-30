// The list of cards: names, sets, numbers, versions, where the pictures are
let L; export const set = j => { L = j; };
const B = ['https://assets.tcgdex.net/en/', 'https://images.pokemontcg.io/', 'https://images.scrydex.com/pokemon/'];
const src = i => { const s = L.img[i]; return B[+s[0]] + s.slice(1); };
export const small = i => { const s = src(i); return L.img[i][0] === '0' && !/\.\w{3,4}$/.test(s) ? s + '/low.webp' : s; };
export const large = i => { const s = src(i), k = L.img[i][0]; if (L.big?.[i]) return L.big[i]; return k === '0' ? (/\.\w{3,4}$/.test(s) ? s.replace(/\/low\.webp$/, '/high.webp') : s + '/high.webp') : k === '2' ? s.replace(/\/small$/, '/large') : s.replace(/(?<!_hires)\.png$/, '_hires.png'); };
export const name = i => L.name[i];
// Versions with a picture of their own (Shadowless, patterns) belong to the same card: all are offered, because which one it is can't be seen reliably
const ORDER = ['Normal', 'Regular', 'Non-holo', 'Unlimited', 'Holo', 'Reverse Holo', 'Shadowless', '1st Edition'], rank = v => { const n = ORDER.indexOf(v); return n < 0 ? 99 : n; };
export const card = i => { const v = new Set(); for (const j of [i, ...twins(i)]) if (equal(i, j)) for (const w of L.ways[L.way[j]]) v.add(w || 'Regular'); return { name: L.name[i], set: L.sets[L.set[i]], no: L.no[i], v: [...v].sort((a, b) => rank(a) - rank(b)) }; };
export const twins = i => L.twins[i] ?? [];
// the same card: some have several pictures (1st Edition, patterns)
export const equal = (a, b) => a === b || (L.name[a] === L.name[b] && L.set[a] === L.set[b] && L.no[a] === L.no[b]);
