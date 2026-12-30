// "Your year in cards": what the story says, worked out from a list of someone's cards. Without a page, so the tests can use it (test/year.test.js). year.js shows it.
// Prices never appear in it; they only decide which pictures come first.
import { day, spread, until } from './yearwhen.js';

const ALL = 100, FAN = 9; // ALL: up to so many cards are all shown at once, more than that become a stack
export const SAVED = day(2026, 12, 28); // since that day the site keeps when a card was marked (pages.js)
export const dated = year => day(year, 1, 1) > SAVED; // whether it knows the days of a whole year

const MONTHS = 'January February March April May June July August September October November December'.split(' '), WEEK = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
export const dateOf = n => { const t = new Date(n * 864e5); return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`; };
export const dayOf = n => `${WEEK[new Date(n * 864e5).getUTCDay()]}, ${dateOf(n)}`;
const said = s => s.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’'), nf = n => n.toLocaleString('en-US'), some = (n, one, more = one + 's') => `${nf(n)} ${n === 1 ? one : more}`;

// ── small helpers ──
const best = l => [...l].sort((a, b) => !!b.img - !!a.img || (b.price ?? 0) - (a.price ?? 0)); // the ones with a picture first
const once = (l, key) => { const seen = new Set(); return l.filter(c => !seen.has(key(c)) && seen.add(key(c))); };
const by = (l, keys) => { const m = new Map(); for (const c of l) for (const k of new Set(keys(c))) m.has(k) ? m.get(k).push(c) : m.set(k, [c]); return [...m].sort((a, b) => b[1].length - a[1].length); };
const plain = name => said(name).replace(/ \([^)]*\)/g, '').trim(), artists = c => c.artist ? said(c.artist).split(/, | \+ | & /).map(a => a.trim()).filter(Boolean) : [];
// A card is .3 mm thick.
export function high(n) { const x = n * .012; return x < 1.25 ? 'an inch' : x < 3 ? `${Math.floor(Math.round(x * 2) / 2)}${Math.round(x * 2) % 2 ? '½' : ''} inches` : x < 84 ? `${Math.round(x)} inches` : `${nf(Math.round(x / 12))} feet`; }

// ── the screens ── Each: { k, h, p, cards … }. One that has nothing to say is left out.
function amount(all) {
  const n = all.length, sets = new Set(all.map(c => c.set)), from = all[0].year, to = all.at(-1).year, one = sets.size === 1 ? `All from ${said(all[0].set)}${from === to ? `, ${from}` : ''}.` : from === to ? `All from ${from}.` : '';
  if (n > ALL) return { k: 'stack', n, h: some(n, 'card'), p: `${one ? `${one} ` : ''}That’s a stack about ${high(n)} high. Each line is one card${from === to ? '' : ', the oldest at the bottom'}.`, cards: all, card: best(all)[0] };
  const old = all.filter(c => c.d === all[0].d); return { k: 'all', n, h: some(n, 'card'), p: one || (old.length === 1 ? `The oldest is ${plain(old[0].name)} from ${from}.` : `The oldest are from ${from}.`), cards: all };
}
function years(all, year) {
  const of = new Map(by(all, c => [c.year])); if (of.size < 3) return null; const from = all[0].year, to = all.at(-1).year, now = of.get(year)?.length, [top, most] = by(all, c => [c.year])[0];
  return { k: 'years', h: `From ${from} to ${to}`, p: now > 1 ? `${nf(now)} came out in ${year}.` : most.length > 2 ? `${nf(most.length)} are from ${top}.` : `They’re from ${of.size} different years.`, list: Array.from({ length: to - from + 1 }, (_, i) => ({ year: from + i, n: of.get(from + i)?.length ?? 0, card: of.has(from + i) ? best(of.get(from + i))[0] : null })) };
}
function favorite(all, names) {
  const who = by(all, c => (c.sp ?? []).filter(id => names.has(id))), what = by(all.filter(c => !c.sp?.length), c => [plain(c.name)]), [a, b, c] = who, n = a?.[1].length ?? 0, tied = b?.[1].length === n, times = `${nf(n)} times`;
  if (n > 2 && !(tied && c?.[1].length === n)) {
    const old = l => l[0].year === l.at(-1).year ? '' : `The oldest is from ${l[0].year}.`, name = names.get(a[0]);
    if (tied) { const l = once([...a[1], ...b[1]], c => c.id).sort((x, y) => x.d - y.d); return { k: 'many', h: `${name} and ${names.get(b[0])}, ${times} each`, p: old(l), cards: l, name, n }; }
    const first = (what[0]?.[1].length ?? 0) < n;
    return { k: 'many', h: `${name}, ${times}`, p: `${n === all.length ? '' : `You have more ${name} than ${first ? 'anything else' : 'any other Pokémon'}. `}${old(a[1])}`.trim(), cards: a[1], name, n };
  }
  const [x, y] = what, m = x?.[1].length ?? 0; if (who.length || m < 3 || y?.[1].length === m) return null; // no Pokémon at all: energies or trainers
  return { k: 'many', h: `${x[0]}, ${nf(m)} times`, p: m === all.length ? '' : `You have more ${x[0]} than anything else.`, cards: x[1], name: x[0], n: m };
}
const fan = l => once(best(l), c => plain(c.name)).slice(0, FAN);
function artist(all) { const [a, b] = by(all, artists), n = a?.[1].length ?? 0; return n < 3 || b?.[1].length === n ? null : { k: 'fan', h: a[0], p: `${n === all.length ? `All ${nf(n)}` : nf(n)} of your cards are by ${a[0]}.`, cards: fan(a[1]), name: a[0], n }; }
// Only where there isn't much else to say.
function setOf(all) { const [a, b] = by(all, c => [c.set]), n = a[1].length; return !b || n < 3 || b[1].length === n ? null : { k: 'fan', h: said(a[0]), p: `${nf(n)} of your cards are from this set.`, cards: fan(a[1]), n }; }

// ── what the days say, from 2027 on ──
function days(fresh, year) {
  const m = by(fresh, c => [c.since]), top = m[0]; if (m.length < 3) return null; const list = m.map(([d, l]) => [d, l.length]).sort((a, b) => a[0] - b[0]), alone = list.filter(x => x[1] === top[1].length).length === 1;
  return { k: 'days', year, n: fresh.length, h: some(fresh.length, 'new card'), p: `You added them on ${nf(list.length)} days${top[1].length < 2 ? '' : alone ? `, ${nf(top[1].length)} of them on ${dayOf(top[0])}` : `, never more than ${nf(top[1].length)} at once`}.`, list, top: top[1].length, card: best(top[1])[0] };
}
// Within a day they're in the order they were marked.
function ends(fresh) { const l = fresh.map((c, i) => [c, i]).sort((a, b) => a[0].since - b[0].since || a[0].at - b[0].at || a[1] - b[1]).map(x => x[0]), a = l[0], b = l.at(-1); return l.length < 3 || a.since === b.since ? null : { k: 'ends', h: 'First and last', p: l.length === 3 ? 'One other came in between.' : `${nf(l.length - 2)} others came in between.`, cards: [a, b] }; }
// pages: [{ name, no, cards }], the pages of the binders of someone's sets. have: whether they have a card. since: when it was marked.
// A page was filled in the year when its last card came then, on another day than its first. A card without a day was there before days were kept.
export function filled({ pages, have, since, year }) {
  const out = [], from = day(year, 1, 1), to = until(year);
  for (const p of pages) { if (p.cards.length < 9 || !p.cards.every(c => c && have(c.id))) continue; const l = p.cards.map(c => since[c.id] ?? SAVED - 1), a = Math.min(...l), b = Math.max(...l); if (a === b || b < from || b > to) continue; out.push({ ...p, day: b, long: b - a, last: p.cards[l.indexOf(b)].id, sure: a >= SAVED }); }
  return out.sort((a, b) => b.long - a.long || a.day - b.day);
}
function full(list) {
  if (!list.length) return null; const three = list.slice(0, 3).sort((a, b) => a.day - b.day), n = list.length;
  // How long a page took that began before days were kept isn't known. It took longer than it seems, so only one that isn't shown spoils the sentence.
  const sure = list.slice(3).every(p => p.sure); return { k: 'pages', n, h: some(n, 'full page'), p: n > 3 ? `You filled ${nf(n)} pages. ${sure ? 'These three took the longest.' : 'These are three of them.'}` : '', list: three, card: three[0].cards[0] };
}

// ── the picture to post ── Up to three facts, a number and a word or two, and the cards for it: the first ones that have a picture.
function facts({ all, fresh, year, full, days, fav, names }) {
  const now = all.filter(c => c.year === year).length, kinds = new Set(all.flatMap(c => c.sp ?? []).filter(id => names.has(id))).size, sets = new Set(all.map(c => c.set)).size;
  return [days && [days.n, 'new cards'], full && [full.n, full.n === 1 ? 'full page' : 'full pages'], days && days.top > 1 && [days.top, 'on the best day'], [all.length, all.length === 1 ? 'card' : 'cards'], now && now < all.length && [now, `from ${year}`], fav && fav.n < all.length && [fav.n, fav.name], kinds > 2 && [kinds, 'Pokémon'], sets > 1 && [sets, 'sets']].filter(Boolean).slice(0, 3).map(([n, t]) => [nf(n), t]);
}

// cards: [{ id, name, set, year, d, sp, artist, since, price, img }], the oldest first. names: Pokémon's number → name. pages: see filled(). → the screens, first to last, or null without a card.
export function story({ cards, year, names, pages = [] }) {
  const all = cards.filter(c => c.year <= year && !(c.since > until(year))).map((c, at) => ({ at, ...c })); if (!all.length) return null;
  const whole = dated(year), fresh = whole ? all.filter(c => c.since >= day(year, 1, 1)) : [], d = days(fresh, year), f = whole ? full(pages) : null, fav = favorite(all, names), mid = [years(all, year), fav, artist(all)].filter(Boolean);
  if (mid.length < 2) { const s = setOf(all); if (s) mid.push(s); }
  const pics = best(all).filter(c => c.img), top = once(pics, c => plain(c.name));
  return { year, n: all.length, all, screens: [{ k: 'cover', h: `${year}`, p: 'Your year in cards', cards: mixed(pics, 36), card: top[0] }, d, ends(fresh), f, amount(all), ...mid, { k: 'post', h: 'A picture to post', p: 'There are no prices on it.', card: top[0] }].filter(Boolean), facts: facts({ all, fresh, year, full: f, days: d, fav, names }), five: [...top, ...pics.filter(c => !top.includes(c))].slice(0, 14) };
}
// For the first screen: the best ones and some from everywhere, in an order that looks shuffled but is always the same.
function mixed(l, n) { const some = once([...l.slice(0, n >> 1), ...spread(l.slice(n >> 1), n - (n >> 1))], c => c.id), step = [7, 5, 3, 11].find(k => some.length % k) ?? 1; return some.map((_, i) => some[i * step % some.length]); }

// ── the color of a card's kind ── for the lines of the stack, and for cards without a picture. A little different for each. → [hue, saturation, lightness]
const COLORS = { grass: [96, 44, 46], fire: [12, 74, 54], water: [205, 66, 56], lightning: [46, 86, 58], psychic: [275, 42, 56], fighting: [24, 52, 46], darkness: [215, 24, 30], metal: [215, 12, 62], fairy: [330, 58, 68], dragon: [48, 34, 44], colorless: [40, 14, 74] };
export const tint = c => { let h = 0; for (const x of c.id) h = Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0; const t = c.tags?.find(x => x.endsWith('-type'))?.slice(0, -5) ?? Object.keys(COLORS).find(k => c.name.toLowerCase().startsWith(k)), [a, s, l] = COLORS[t] ?? [220, 10, 80]; return [a + h % 17 - 8, s + (h >> 5) % 15 - 7, l + (h >> 9) % 19 - 9]; };
