// The days of "From card to card", made ahead and kept in site/games/hop.json: node build/games-hop-make.js <how many> <folder with a build> <folder with a second list of cards> [days to make again, like 3,17]
// A day: a first and a last card, twelve on the table, and four or five of those lead from one to the other. Two neighbors share the artist (a), the set (s) or the Pokémon (p); x: the artist or the set.
// The other cards are true dead ends: they fit after the first card or before the last one, and then nothing goes on. So exactly one way works. An artist is only asked for if the hand can be recognized (site/games/hop-artists.json), and only believed when two lists of cards say the same (the second one: github.com/PokemonTCG/pokemon-tcg-data).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), FILE = path.join(ROOT, 'site/games/hop.json'), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export const TABLE = 12, TRIES = 4, WEEKDAYS = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const ARTISTS = read(path.join(ROOT, 'site/games/hop-artists.json')).artists; const SHOWN = read(path.join(ROOT, 'site/games/doors.json'))['from-card-to-card'] ?? []; // on the list of games all the time, with what they share

// ── the rules, for the maker and for the tests ──
const ALL = { a: 'by', s: 'set', p: 'p' }, KINDS = ['a', 's', 'p'];
export const share = (d, i, j, k) => k === 'x' ? d.by[i] === d.by[j] || d.set[i] === d.set[j] : d[ALL[k]][i] === d[ALL[k]][j];
// The whole way as numbers of cards, with the first and the last one.
export const wayOf = d => [0, ...d.way, d.cards.length - 1];
// Every way through the table that holds, up to a few.
export function ways(d, most = 3) {
  const L = d.k.length - 1, G = d.cards.length - 1, out = [], way = []; const go = at => { if (out.length >= most) return; if (way.length === L) { if (share(d, at, G, d.k[L])) out.push([...way]); return; } for (let i = 1; i < G; i++) if (!way.includes(i) && share(d, at, i, d.k[way.length])) { way.push(i); go(i); way.pop(); } }; go(0); return out;
}
// Everything that's wrong with a day. Nothing: it can be played.
export function faults(d) {
  const w = wayOf(d), n = d.cards.length, out = [], say = i => `${i}:${d.cards[i]}`; if (n !== TABLE + 2 || [d.by, d.set, d.p].some(l => l.length !== n)) out.push('not fourteen cards'); if (new Set(d.cards).size !== n) out.push('a card twice'); if (d.k.length !== w.length - 1) out.push('not a link for each step');
  for (let i = 0; i < d.k.length; i++) { if (!share(d, w[i], w[i + 1], d.k[i])) out.push(`step ${i + 1} doesn’t hold`); if (KINDS.filter(q => share(d, w[i], w[i + 1], q)).length !== 1) out.push(`step ${i + 1} holds twice`); }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (d.p[i] === d.p[j] && d.by[i] === d.by[j]) out.push(`${say(i)} and ${say(j)} look the same`);
  const all = ways(d); if (all.length !== 1) out.push(`${all.length} ways`); else if (String(all[0]) !== String(d.way)) out.push('another way than the one it says'); return out;
}

// ── chance ──
export function chance(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; let s = h || 1; return () => { s = s + 0x6D2B79F5 >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = R => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(6.2832 * R()), mix = (l, R) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ── the cards ──
// Cards look alike within a time, by their frame: a set is only a question among cards of the same one.
const FRAMES = [200209, 200307, 200705, 201002, 201104, 201402, 201702, 202002, 202303, 202509], frame = d => { const i = FRAMES.findIndex(x => d < x); return i < 0 ? FRAMES.length : i; };
// No promos, kits, energies or sets that print older cards again.
const OUT = /Promo|McDonald|POP Series|Trainer Kit|Miscell|League|Deck Excl|Battle Academy|Classic|Energies|Celebr|Rumble|Best of|Base Set 2|Legendary Collection|Evolutions$|Stadium|Exclusives|First Battle|Prize Pack|Starter Set|Call of Legends|Dragon Vault|Double Crisis|Detective|Jumbo|World Championship|Shiny Vault|Radiant Collection|Southern Islands/;
// Pictures over the whole card: there most artists draw in another way than on their other cards.
const FREE = ['illustration-rare', 'special-illustration-rare', 'full-art', 'gallery', 'alt-art'];
const plain = s => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''), word = s => plain(s).replace(/(ex|gx|v|vmax|vstar|lvx|break)$/, '');
export function pool(dist, second) {
  const facts = {}, mons = new Map(), J = f => read(path.join(dist, 'data', f)); for (const f of fs.readdirSync(path.join(dist, 'data/facts'))) Object.assign(facts, J(`facts/${f}`)); for (const m of J('pokemon.json').pokemon) mons.set(m.id, m.name);
  const other = new Map(); for (const f of fs.readdirSync(path.join(second, 'cards/en'))) for (const c of read(path.join(second, 'cards/en', f))) other.set(c.id, c);
  // The number of a card in the second list, from its picture's address.
  const twin = c => { const m = /tcgdex\.net\/en\/[^/]+\/([^/]+)\/([^/]+)$/.exec(c.img ?? '') ?? /(?:scrydex\.com\/pokemon|pokemontcg\.io)\/([a-z0-9]+)[-/](\w+)/.exec(c.img ?? ''); if (!m) return null; const [, s, n] = m, z = s.replace(/^([a-z]+)0*(\d+)/, '$1$2'); for (const a of [s, z, z.replace(/\.(\d)$/, 'pt$1'), s.replace('.', '')]) for (const b of [n, n.replace(/^0+/, '')]) { const t = other.get(`${a}-${b}`); if (t) return t; } return null; };
  const seen = new Set(), shown = new Set(), out = []; for (const f of fs.readdirSync(path.join(dist, 'data/sets')).sort()) for (const c of J(`sets/${f}`).cards) {
    if (SHOWN.includes(c.id)) shown.add(c.grp);
    if (seen.has(c.grp) || c.vo || c.sp?.length !== 1 || !c.img || OUT.test(c.set) || c.odd || c.saved || c.stamp || c.tags?.some(t => t === 'rainbow' || t === 'gold') || /LEGEND|V-UNION|\bUnown\b/.test(c.name) || /tcgplayer/.test(c.img)) continue; // rainbow and gold: one look for all, whoever drew them; LEGEND: half a picture, turned; Unown: a letter
    const by = facts[c.pid]?.artist, t = twin(c); if (!by || !t || /&|,| and |\/| \+ /.test(by) || plain(t.artist) !== plain(by) || word(t.name) !== word(c.name.replace(/ [A-Z]*\d+$/, ''))) continue;
    seen.add(c.grp); const r = ARTISTS[by], y = Math.floor(c.d / 100); out.push({ id: c.id, grp: c.grp, name: c.name, by, set: c.set, p: mons.get(c.sp[0]), d: c.d, y, e: frame(c.d), hand: r && !c.tags?.includes('shiny') && !(r[0] < 3 && c.tags?.some(t => FREE.includes(t))) && y >= (r[2] ?? 0) && y <= (r[3] ?? 9999) ? r[0] : 0, look: r?.[1] ?? 'plain', big: / ex\b|\bEX\b|GX|\bV\b|VMAX|VSTAR|LV\.X|BREAK|◇|★| Star$/.test(c.name) });
  }
  return out.filter(c => !shown.has(c.grp));
}

// ── players, only made up ── set, art: how many sets and artists someone knows for sure. eye: how well someone sees that two pictures are by the same hand.
export const WHO = { child: { set: .12, art: .03, eye: .5 }, some: { set: .55, art: .3, eye: 1.1 }, most: { set: .85, art: .45, eye: 1.4 } };
// → in which try the way was found, or 9. ahead: thinks it through to the end; otherwise it takes what fits best next, and never looks further.
export function play(d, cards, who, ahead, R) {
  const N = cards.length, L = d.way.length, K = d.k, kA = cards.map((_, i) => !i || i === N - 1 || R() < who.art), kS = cards.map((_, i) => !i || i === N - 1 || R() < who.set), not = new Set(), key = (k, i, j) => k + Math.min(i, j) + '-' + Math.max(i, j), feel = new Map();
  const eye = (i, j) => { const q = key('', i, j); if (!feel.has(q)) { const same = share(d, i, j, 'a'), e = who.eye * (same ? [.5, .8, 1, 1.5][Math.min(cards[i].hand, cards[j].hand)] : 1), x = gauss(R) + (same ? e : 0), r = Math.exp(e * x - e * e / 2); feel.set(q, .1 * r / (.1 * r + .9)); } return feel.get(q); };
  const bel = (i, j, k) => { if (not.has(key(k, i, j))) return 0; if (k === 'x') return 1 - (1 - bel(i, j, 'a')) * (1 - bel(i, j, 's')); if (k === 'p') return share(d, i, j, 'p') ? 1 : 0; if (k === 's') return cards[i].e !== cards[j].e ? 0 : kS[i] && kS[j] ? +share(d, i, j, 's') : .3; return kA[i] && kA[j] ? +share(d, i, j, 'a') : eye(i, j); };
  for (let t = 1; t <= TRIES; t++) {
    let best = null, bv = -1; const way = [];
    if (ahead) { const go = (at, v) => { if (v <= bv) return; if (way.length === L) { const q = v * bel(at, N - 1, K[L]); if (q > bv) { bv = q; best = [...way]; } return; } for (let i = 1; i < N - 1; i++) if (!way.includes(i)) { const q = v * bel(at, i, K[way.length]); if (q > 0) { way.push(i); go(i, q); way.pop(); } } }; go(0, 1); }
    else { best = []; let at = 0; for (let s = 0; s < L; s++) { const l = Array.from({ length: N - 2 }, (_, i) => i + 1).filter(i => !best.includes(i)), o = l.map(i => [bel(at, i, K[s]), i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]); at = o.length ? o[0][1] : l[Math.floor(R() * l.length)]; best.push(at); } }
    if (!best) return 9; const w = [0, ...best, N - 1]; let ok = 0; for (let s = 0; s <= L; s++) if (share(d, w[s], w[s + 1], K[s])) ok++; else not.add(key(K[s], w[s], w[s + 1])); if (ok === L + 1) return t; for (const i of best) kA[i] = kS[i] = true;
  }
  return 9;
}

// ── making a day ──
// From Monday to Sunday: the links, how clear the artists' hands are at least, how many years lie between two cards of one artist at most, how many links only say "artist or set", and how many tries someone who has collected for some years should need.
const PLAN = [
  { k: ['apsap', 'pasap'], hand: 3, years: 12, x: 0, want: 1.6 },
  { k: ['spasap', 'apsapa'], hand: 2, years: 8, x: 0, want: 1.8 },
  { k: ['psapsa', 'apsapa', 'spasap'], hand: 2, years: 8, x: 0, want: 2 },
  { k: ['apsapa', 'psapsa', 'apsaps'], hand: 2, years: 10, x: 0, want: 2.2 },
  { k: ['psapsa', 'apsapa', 'spasap'], hand: 2, years: 10, x: 1, want: 2.4 },
  { k: ['apsapa', 'apsaps', 'psapsa'], hand: 2, years: 12, x: 1, want: 2.6 },
  { k: ['apsaps', 'apsapa', 'spasap'], hand: 2, years: 12, x: 2, want: 2.9 },
];
export const weekday = day => (day + 1) % 7; // the first day is a Tuesday

export function maker(all) {
  const VAL = { a: 'by', s: 'set', p: 'p' }, hubs = Object.fromEntries(KINDS.map(k => [k, Map.groupBy(all, c => c[VAL[k]])])), eq = (x, y, k) => x[VAL[k]] === y[VAL[k]], only = (x, y, k) => KINDS.every(q => eq(x, y, q) === (q === k)), pick = (l, R) => l[Math.floor(R() * l.length)], known = new Set([...hubs.p].filter(([, l]) => l.length >= 5).map(([p]) => p)), easy = all.filter(c => known.has(c.p));
  // old(c): used not long ago
  function one(day, R, old) {
    const P = PLAN[weekday(day)], K = pick(P.k, R), L = K.length, fine = c => known.has(c.p) && !old(c) && !(c.big && R() < .5);
    const step = (from, k, not, hand) => { const l = hubs[k].get(from[VAL[k]]); for (let t = 0; t < 60; t++) { const x = pick(l, R); if (!fine(x) || !only(from, x, k) || not.includes(x)) continue; if (k === 'a' && (x.hand < hand || from.hand < hand || Math.abs(x.y - from.y) > P.years)) continue; return x; } return null; };
    let c = null; for (let t = 0; t < 200 && !c; t++) { const x = pick(easy, R); if (fine(x) && (K[0] !== 'a' || x.hand >= P.hand)) c = x; } if (!c) return null; const way = [c]; for (const k of K) { const x = step(way.at(-1), k, way, P.hand); if (!x) return null; way.push(x); }
    for (let i = 0; i < way.length; i++) for (let j = i + 2; j < way.length; j++) if (KINDS.some(q => eq(way[i], way[j], q))) return null; // no short cuts
    // Dead ends: three cards on from the first one, three back from the last one, and one or two more. Each of them is true, up to where it stops.
    const more = [], short = TABLE - (L - 1) - 6; for (const [at, dir, len] of [[0, 1, 3], [L, -1, 3], [K[0] === 'p' ? L : 0, K[0] === 'p' ? -1 : 1, short]]) { let cur = way[at]; for (const k of dir > 0 ? K.slice(at, at + len) : [...K.slice(at - len, at)].reverse()) { const x = step(cur, k, [...way, ...more], 1); if (!x) return null; more.push(x); cur = x; } }
    const loose = mix([...way.slice(1, -1), ...more], R), cards = [way[0], ...loose, way.at(-1)]; if (K[0] !== 'p' && loose.some(x => x.p === way[0].p) || way[0].p === way.at(-1).p) return null;
    // Something for everybody: cards of several times, and by enough artists.
    if (new Set(loose.map(x => x.e)).size < 4 || new Set(way.map(x => x.e)).size < 3 || new Set(loose.map(x => x.by)).size < 6 || cards.filter(x => x.big).length > 4) return null;
    let k = K; if (P.x) for (const i of mix([...K].map((q, i) => i).filter(i => K[i] !== 'p'), R).slice(0, P.x)) k = k.slice(0, i) + 'x' + k.slice(i + 1);
    const d = { k, cards: cards.map(x => x.id), by: cards.map(x => x.by), set: cards.map(x => x.set), p: cards.map(x => x.p), way: way.slice(1, -1).map(x => cards.indexOf(x)) }; return faults(d).length ? null : { d, cards, way };
  }
  return { one, by: new Map(all.map(c => [c.id, c])) };
}

const many = (d, cards, who, ahead, R, N) => { let s = 0, lost = 0; for (let i = 0; i < N; i++) { const t = play(d, cards, WHO[who], ahead, R); s += Math.min(t, TRIES + 1); if (t > TRIES) lost++; } return { tries: s / N, lost: lost / N }; };
// days: what's there. again: numbers of days to be made anew. seed: another one gives other days.
export function make({ all, count, days = [], again = [], log = () => {}, seed = 1 }) {
  const M = maker(all), out = [...days], card = new Map(), mon = new Map(), art = new Map(), put = (m, k, day) => { (m.get(k) ?? m.set(k, []).get(k)).push(day); }, note = (d, day) => { for (const id of d.cards) { const c = M.by.get(id); if (c) put(card, c.grp, day); } const w = wayOf(d); for (const i of w) put(mon, d.p[i], day); [...d.k].forEach((k, i) => { if (d.by[w[i]] === d.by[w[i + 1]]) put(art, d.by[w[i]], day); }); };
  out.forEach((d, i) => { if (d && !again.includes(i)) note(d, i); }); const told = [], near = (m, k, day, gap) => m.get(k)?.some(x => Math.abs(x - day) < gap);
  for (let day = 0; day < count; day++) {
    if (out[day] && !again.includes(day)) continue; const R = chance(`from card to card ${seed} ${day}`), P = PLAN[weekday(day)], found = [], old = c => near(card, c.grp, day, 180) || near(mon, c.p, day, 7);
    for (let t = 0; t < 60000 && found.length < 30; t++) {
      const x = M.one(day, R, old); if (!x) continue; const w = x.way, hands = [...x.d.k].map((k, i) => w[i].by === w[i + 1].by ? w[i].by : null).filter(Boolean); if (hands.some(a => near(art, a, day, (ARTISTS[a][0] === 3 ? 6 : 9) * (t < 20000 ? 1 : .5)))) continue;
      const a = many(x.d, x.cards, 'some', true, R, 24), child = many(x.d, x.cards, 'child', true, R, 24), rash = many(x.d, x.cards, 'most', false, R, 24); found.push({ ...x, far: Math.abs(a.tries - P.want) + (rash.lost < .4 ? .6 : 0) + (child.lost > .5 ? .5 : 0) });
    }
    if (!found.length) throw new Error(`nothing for day ${day}`); const b = found.sort((x, y) => x.far - y.far)[0]; out[day] = b.d; note(b.d, day); told.push({ day, ...b }); if (day % 35 === 34) log(`${day + 1} days`);
  }
  return { days: out, told };
}

if (process.argv[1] === import.meta.filename) {
  const [count, dist, second, again = ''] = process.argv.slice(2), all = pool(dist, second), days = fs.existsSync(FILE) ? read(FILE).days : []; console.log(`${all.length} cards, ${all.filter(c => c.hand).length} by artists one can recognize`);
  const r = make({ all, count: +count, days, again: again ? again.split(',').map(Number) : [], log: console.log, seed: process.env.SEED ?? 1 }); fs.writeFileSync(FILE, `{ "days": [\n${r.days.map(d => JSON.stringify(d)).join(',\n')}\n] }\n`);
  const R = chance('told'); for (let w = 0; w < 7; w++) { const l = r.told.filter(t => weekday(t.day) === w); if (!l.length) continue; console.log(`${WEEKDAYS[w]}: ${[['child', true], ['some', true], ['most', true], ['most', false]].map(([who, ahead]) => { let a = 0, b = 0; for (const t of l) { const m = many(t.d, t.cards, who, ahead, R, 40); a += m.tries; b += m.lost; } return `${who}${ahead ? '' : ', without thinking ahead,'} ${(a / l.length).toFixed(1)} tries, ${Math.round(b / l.length * 100)} % lost`; }).join('; ')}`); }
}
