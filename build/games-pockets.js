// Nine pockets: the list of all cards with everything its rules ask for (web/games/pockets-rules.js), made with every build, so new sets can be played at once.
// The pages themselves are in site/games/pockets.json, made ahead by build/games-pockets-make.js. The attacks are in site/games/pockets-moves.json, from build/games-pockets-moves.js.
import fs from 'node:fs';
import path from 'node:path';
import { buildCollections } from './collections.js';
import { foilRooms } from './foilrooms.js';
import { ERAS } from './tags.js';
import { read as readCards, readMoves, TEXT } from '../web/games/pockets-rules.js';
import { examples, holds, outOf, said } from './games-pockets-examples.js';

const ROOT = path.resolve(import.meta.dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const LETTER = { Grass: 'G', Fire: 'R', Water: 'W', Lightning: 'L', Psychic: 'P', Fighting: 'F', Darkness: 'D', Metal: 'M', Colorless: 'C', Dragon: 'N', Fairy: 'Y' };
// Each distance to the one before, so a long list of cards takes little room.
const packed = l => l.map((x, i) => (x - (i ? l[i - 1] : 0)).toString(36)).join(' '), pidOf = c => +c.grp.split('-').at(-1);
const curly = s => s.replace(/"([^"]+)"/g, '“$1”').replace(/'/g, '’');

// Which cards with a rule's look, foil or print there are: by the tag of any of their versions, or of the card itself.
const ANY = { balls: 'ball-pattern', early: 'prerelease', pumpkin: 'halloween', staff: 'staff', ed1: 'first-edition' };
const OWN = { full: 'full-art', ir: 'illustration-rare', sir: 'special-illustration-rare', rainbow: 'rainbow', shiny: 'shiny', gallery: 'gallery', dark: 'dark', delta: 'delta-species', EX: 'ex-old', gx: 'gx', V: 'v', vmax: 'vmax', tag: 'tag-team', lvx: 'lv-x', prime: 'prime', brk: 'break', mega: 'mega', radiant: 'radiant', star: 'gold-star', light: 'light', plasma: 'team-plasma', own: 'owned', rocket: 'team-rocket', tr: 'trainer', stadium: 'stadium', supporter: 'supporter' };
const BINDER = { exs: ['ex-series-pokemon-ex'], SP: ['pokemon-sp'], trait: ['ancient-traits'], tera: ['tera-pokemon'], eevee: ['eeveelutions'], fossil: ['fossil-pokemon'], baby: ['baby-pokemon'], ultra: ['ultra-beasts'], paradox: ['ancient-pokemon', 'future-pokemon'], legendary: ['legendary-pokemon'], mythical: ['mythical-pokemon'], ghost: ['ghost-pokemon'], dragon: ['dragon-pokemon'], starter: /-starters$/ };
const ROOM = { cosmos: 'cosmos', ice: 'cracked-ice', symbols: 'energy-pattern' };
export const VERSIONS = ['n', 'h', 'u', 'uh', '1', '1h', 'r', '']; // how the id of a version ends; first: that of the card's first version, in this order
const DEED = { s: 'sleep', p: 'poison', b: 'burn', z: 'para', q: 'conf', c: 'coin', h: 'hurts', t: 'ten', w: 'power', o: 'poke', y: 'body' };
const FEW = /POP Series|Trainer Kit|League &|Deck Excl|Battle|Misc|Sample|Prize Pack|My First|Starter|Player Pl|Kids WB|Southeast|Classic|Trick or Trade|Rumble|Southern|Best of/; // sold or given away in ways that some call a promo and some don't

// How well known a card is, 0 to 1: what it costs, what all cards of its Pokémon (or with its name) are worth together, what its set is worth per card. Half by rank and half by amount, because near the top all ranks are 0.99.
function fame(cards) {
  const rank = m => { const l = [...m].sort((a, b) => a[1] - b[1]), o = new Map(); for (let i = 0; i < l.length;) { let j = i; while (j < l.length && l[j][1] === l[i][1]) j++; for (let k = i; k < j; k++) o.set(l[k][0], (i + j - 1) / 2 / Math.max(1, l.length - 1)); i = j; } return o; };
  const amount = m => { const v = [...m.values()].filter(x => x > 0).map(Math.log), lo = Math.min(...v), hi = Math.max(...v); return new Map([...m].map(([k, x]) => [k, x > 0 && hi > lo ? (Math.log(x) - lo) / (hi - lo) : 0])); }, half = m => { const a = rank(m), b = amount(m); return new Map([...m.keys()].map(k => [k, (a.get(k) + b.get(k)) / 2])); };
  const price = c => c.pr ?? 0, add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v), mon = new Map(), name = new Map(), set = new Map(), size = new Map();
  for (const c of cards) { if (c.sp.length) for (const s of c.sp) add(mon, s, Math.min(price(c), 1500)); else add(name, c.n, 1); add(set, c.set, Math.min(price(c), 300)); add(size, c.set, 1); } for (const [k, v] of set) set.set(k, v / size.get(k));
  const m = half(mon), n = rank(name), s = half(set), p = half(new Map(cards.map(c => [c, price(c)])));
  return rank(new Map(cards.map(c => [c, .44 * p.get(c) + .44 * (c.sp.length ? Math.max(...c.sp.map(x => m.get(x) ?? 0)) : .75 * n.get(c.n)) + .12 * s.get(c.set) + (c.d < 200101 ? .16 : 0)])));
}

// ctx: what build() has: { pockets, facts, species, sets }. moves: site/games/pockets-moves.json → { cards, moves }
export function table({ pockets, facts, species, sets, moves = read('site/games/pockets-moves.json'), rooms = read('site/foilrooms.json').rooms, kinds = read('site/foils.json').kinds, lists }) {
  const binders = new Map(buildCollections({ pockets, species, sets, facts, ...(lists && { lists }) }).map(b => [b.slug, new Set(b.cards.map(c => c.grp))])), foils = new Map(foilRooms({ pockets, rooms, kinds }).map(r => [r.key, new Set(r.list.map(c => c.grp))]));
  const inBinder = Object.entries(BINDER).map(([k, want]) => { const l = [...binders].filter(([slug]) => want instanceof RegExp ? want.test(slug) : want.includes(slug)).map(b => b[1]); return [k, grp => l.some(s => s.has(grp))]; });
  const groups = [...Map.groupBy(pockets, c => c.grp).values()].map(l => l.sort((a, b) => a.vo - b.vo)), slugs = new Map(sets.map((s, i) => [s.name, i])), eraOf = new Map(sets.map(s => [s.name, s.mixed ? '' : s.era ?? '']));
  const known = new Map(moves.cards.split('\n').map(r => { const [pid, does, names] = r.split(' '); return [parseInt(pid, 36), { does, names: names ? names.split('.').map(x => parseInt(x, 36)) : [] }]; }));
  const cards = groups.map(l => {
    const c = l[0], no = c.no.split('/')[0], all = l.map(x => facts[x.gid]?.[x.pid]).filter(Boolean), f = all.find(x => x.artist) ?? all[0] ?? {}, any = new Set(l.flatMap(x => x.tags)), own = new Set(c.tags), prices = l.map(x => x.price).filter(x => x != null);
    const n = curly((no && c.name.endsWith(` ${no}`) ? c.name.slice(0, -no.length - 1) : c.name).replace(/ CL[BCV]$/, '')), sub = f.sub ?? [], x = { c, l, n, no: c.no, set: c.set, d: Math.min(...l.map(v => v.d)), a: f.artist ? curly(f.artist) : null, h: f.hp ?? null, t: (f.types ?? []).map(t => LETTER[t]).join(''), sp: c.sp, pr: c.price ?? (prices.length ? Math.max(...prices) : null), pid: pidOf(c), img: c.img ?? l.find(v => v.img)?.img ?? null, on: new Set(), unsure: new Set() };
    // The stage as it's printed at the top left. 8: something else stands there (VMAX, LV.X), 9: not known.
    x.k = !x.sp.length ? 9 : /BREAK|VMAX|VSTAR|Level-Up|LEGEND|V-UNION/.test(sub.join()) ? 8 : ['Basic', 'Stage 1', 'Stage 2'].findIndex(s => sub.includes(s)); if (x.k < 0) x.k = sub.includes('MEGA') ? 8 : 9; if (x.sp.length && !x.t) x.t = c.tags.filter(t => t.endsWith('-type')).map(t => LETTER[t[0].toUpperCase() + t.slice(1, -5)]).filter(Boolean).join('');
    for (const [k, t] of Object.entries(ANY)) if (any.has(t)) x.on.add(k); for (const [k, t] of Object.entries(OWN)) if (own.has(t)) x.on.add(k); for (const [k, r] of Object.entries(ROOM)) if (foils.get(r)?.has(c.grp)) x.on.add(k); for (const [k, has] of inBinder) if (has(c.grp)) x.on.add(k);
    if (own.has('basic-energy') || own.has('special-energy')) x.on.add('en'); if (l.some(v => v.join !== undefined)) x.on.add('joined'); if (['alolan', 'galarian', 'hisuian', 'paldean'].some(t => own.has(t))) x.on.add('reg');
    if (c.type === 'Promo') x.on.add('promo'); else if (FEW.test(c.set) || any.has('promo')) x.unsure.add('promo');
    // Some lists don't say for every card that its picture covers it.
    if (!x.on.has('full') && (c.type === 'Promo' || /Shiny|Hyper|Classic|Futur|Black White|RGB|Special|Amazing|Radiant/.test(c.type) || (/^(\d+)\/(\d+)$/.test(c.no) && +c.no.split('/')[0] > +c.no.split('/')[1] && c.d >= 201100))) x.unsure.add('full');
    if (!x.on.has('shiny') && x.sp.length && (/Illustration|Promo|Classic/.test(c.type) || own.has('full-art') || own.has('gold'))) x.unsure.add('shiny'); // a shiny Pokémon in a picture without a word about it
    if (x.sp.length) {
      const flavor = all.map(v => v.flavor).find(Boolean); if (flavor) { for (const w of Object.keys(TEXT)) if (new RegExp(`\\b${w}`, 'i').test(flavor)) x.on.add(`says-${w}`); } else if (!/ (ex|EX|GX|V|VMAX|VSTAR|V-UNION|LEGEND|BREAK)$/.test(n) && !own.has('mega')) x.on.add('notext');
      const m = known.get(x.pid); x.moves = m?.names ?? null; if (!m) x.on.add('nomove'); else for (const ch of m.does) { const k = DEED[ch.toLowerCase()]; if (k) (ch === ch.toLowerCase() ? x.on : x.unsure).add(k); }
    }
    return x;
  });
  const v = fame(cards); cards.sort((a, b) => a.d - b.d || slugs.get(a.set) - slugs.get(b.set) || (parseInt(a.no.replace(/\D*/, '')) || 999) - (parseInt(b.no.replace(/\D*/, '')) || 999) || a.no.localeCompare(b.no) || a.pid - b.pid);
  const index = () => { const m = new Map(); return { m, of: k => k == null ? -1 : m.get(k) ?? m.set(k, m.size).get(k) }; }, N = index(), A = index(), S = new Map();
  for (const [name, l] of Map.groupBy(cards, c => c.set)) { const days = Object.entries(Object.groupBy(l, c => c.d)).sort((a, b) => b[1].length - a[1].length); S.set(name, [S.size, +days[0][0]]); }
  // Addresses of pictures: the part that many share, and what's left of it. Where that's only the number, nothing.
  const P = index(), pic = c => { if (!c.img) return ''; const m = c.img.match(/^(.*\/(?:[a-z0-9.]+-)?)([^/]*?)(\/small|\.png)?$/), k = P.of(`${m[1]}|${m[3] ?? ''}`), plain = c.no.split('/')[0]; return `${k.toString(36)}${m[2] === plain ? '' : ` ${m[2]}`}`; };
  // k: the stage. id: a card's number at TCGplayer, which the ids of its versions begin with; also: more numbers of the same card.
  const out = { n: [], no: [], id: packed(cards.map(c => c.pid)), s: [], d: {}, a: [], h: [], t: [], k: '', first: '', sp: {}, v: [], pic: [], flags: {}, unsure: {} }, flags = {}, unsure = {}, also = [], who = new Map([...Map.groupBy(cards, c => c.n)].map(([n, l]) => [n, l[0].sp])); // who's on a card is the same for all with its name, nearly
  cards.forEach((c, i) => {
    const [s, d] = S.get(c.set); out.n.push(N.of(c.n)); out.no.push(c.no); out.s.push(s); if (c.d !== d) out.d[i] = c.d; out.a.push(A.of(c.a)); out.h.push(c.h ?? 0); out.t.push(c.t); out.k += c.k; out.first += Math.max(0, VERSIONS.indexOf(c.c.id.split('-')[1] ?? '')); if (`${who.get(c.n)}` !== `${c.sp}`) out.sp[i] = c.sp; out.v.push(Math.round(v.get(c) * 255)); out.pic.push(pic(c));
    for (const p of new Set(c.l.map(x => x.pid))) if (+p !== c.pid) also.push([+p, i]); for (const k of c.on) (flags[k] ??= []).push(i); for (const k of c.unsure) if (!c.on.has(k)) (unsure[k] ??= []).push(i);
  });
  also.sort((a, b) => a[0] - b[0]); out.also = [packed(also.map(x => x[0])), packed(also.map(x => x[1]))]; for (const [k, l] of Object.entries(flags)) out.flags[k] = packed(l); for (const [k, l] of Object.entries(unsure)) out.unsure[k] = packed(l);
  Object.assign(out, { names: [...N.m.keys()], who: [...N.m.keys()].map(n => { const l = who.get(n); return l.length === 1 ? l[0] : l.length ? l : 0; }), artists: [...A.m.keys()], pics: [...P.m.keys()], sets: [...S].map(([name, [, d]]) => [curly(name), d, eraOf.get(name) ?? '']), eras: ERAS.map(e => [e.from, e.slug]), dex: Object.fromEntries(species.map(s => [s.id, [s.from ?? 0, s.line]])) });
  // The attacks in the order of the cards, the most common ones with the shortest numbers.
  const often = new Map(); for (const c of cards) for (const m of c.moves ?? []) often.set(m, (often.get(m) ?? 0) + 1); const order = [...often].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(x => x[0]), at = new Map(order.map((m, i) => [m, i.toString(36)]));
  return { versions: cards.map(c => c.l), cards: out, moves: { names: order.map(m => curly(moves.names[m])), cards: cards.map(c => !c.moves ? '' : c.moves.length ? c.moves.map(m => at.get(m)).join('.') : '-').join(' ') } };
}
// Which version shows a rule about foils and stamps. The others show the card's first one.
const shows = { ...Object.fromEntries(Object.entries(ANY).map(([k, t]) => [k, v => v.tags.includes(t)])) };
const once = new WeakMap(), tableOf = ctx => once.get(ctx.pockets) ?? once.set(ctx.pockets, table(ctx)).get(ctx.pockets); // days() and files() ask for the same one
// The pages with an example for each of their rules: ex: [{ c: [id, …], s, w }, …] in the order of the rules, out: ids that aren't in the game.
function withExamples(ctx) {
  const { cards, moves, versions } = tableOf(ctx), D = readMoves(moves, readCards(cards)), rooms = new Map(foilRooms({ pockets: ctx.pockets, rooms: read('site/foilrooms.json').rooms, kinds: read('site/foils.json').kinds }).map(r => [r.key, new Set(r.list.map(c => c.id))])); let fresh = 0;
  const has = c => versions[c.i].some(v => v.img), first = c => versions[c.i].find(v => v.img), versionOf = (c, r) => { const room = ROOM[r[0]] && rooms.get(ROOM[r[0]]), is = room ? v => room.has(v.id) : shows[r[0]]; return (is && versions[c.i].find(v => v.img && is(v)) || first(c)).id; };
  const flavorOf = c => versions[c.i].map(v => ctx.facts[v.gid]?.[v.pid]?.flavor).find(Boolean) ?? '', cardOf = id => D.by.get(parseInt(id)), uses = new Map();
  const days = ctx.stored.map(({ ex: old, ...P }, day) => {
    const kept = (old ?? []).map((l, i) => { const x = l.map(cardOf); return x.every(c => c && has(c)) && holds(P, D, i, x) ? x : null; }), all = kept.length === 6 && kept.every(Boolean); if (!all) fresh++;
    const { ex, out } = all ? { ex: kept, out: outOf(P, D, kept) } : examples(P, D, { day, has, kept, uses }), rules = [...P.rows, ...P.cols];
    return { ...P, ex: ex.map((l, i) => l.length ? { c: l.map(c => versionOf(c, rules[i])), ...said(rules[i], l, D, flavorOf) } : null), ...(out.length && { out: out.map(c => first(c).id) }) };
  }); if (fresh) ctx.log?.(`Nine pockets: new examples for ${fresh} pages`); return days;
}
export const games = { 'nine-pockets': { days: ctx => ctx.species ? withExamples(ctx) : ctx.stored, cards: e => (e.ex ?? []).flatMap(x => x?.c ?? []), files: async ctx => { if (!ctx.species) { ctx.log?.('Nine pockets: no list of Pokémon, so no cards'); return {}; } const { cards, moves } = tableOf(ctx); ctx.log?.(`Nine pockets: ${cards.n.length} cards, ${moves.names.length} attacks`); return { cards, moves }; } } };
