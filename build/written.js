// Each binder once more as plain text, in the page before the app draws it: a heading, what's in it, and its cards with links to their Pokémon, sets and artists.
// Without JavaScript it's the whole page. With it, it stands under the binder (web/app/words.js), for whoever scrolls down and for search engines, which keep a page as it is after its scripts have run.
// Only what the lists really say goes in here: counts, dates, today's prices. No reviews, no opinions, no advice.
import { address } from '../web/pictures.js';
import { pathOf, tabTitle } from '../web/share.js';
import { artistsOf, open, shownIn } from './shelves.js';
import { masterSays, partsOf, tally } from './master.js';

const FITS = 165; // letters of a description that a results page shows
export const ROWS = 300, PICTURES = 18; // cards in a page, and how many of them with their picture
// A kind of card has all of them, under a heading for each set. Up to how many of them with a picture, and up to how many each on a line of its own; more than that only by name and number.
export const SHOWN = 700, LINED = 3000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const text = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`, usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 1000 ? 2 : 0 });
const list = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, when = d => d % 100 ? `${MONTHS[d % 100 - 1]} ${Math.floor(d / 100)}` : String(Math.floor(d / 100)), link = (key, words) => `<a href="${pathOf(key)}">${text(words)}</a>`;
export const nameOf = c => { const n = c.no?.split('/')[0]; return (n && c.name.endsWith(` ${n}`) ? c.name.slice(0, -n.length - 1) : c.name).replace(/ Prism Star$/, ' ◇').replace(/ Star(?= δ$|$)/, ' ★'); };

// How a set is numbered: 203 cards with its own numbers and 34 above them. null when it can't be said for certain.
export function numbering(cards) {
  const nos = [...new Set(cards.map(c => c.no ?? ''))].map(x => x.match(/^(\d+)\/(\d+)$/)); if (!nos.length || nos.some(m => !m)) return null;
  const of = +nos[0][2], got = new Set(nos.map(m => +m[1])); if (nos.some(m => +m[2] !== of)) return null; const own = [...got].filter(n => n >= 1 && n <= of).length; return own === of ? { own, more: got.size - own } : null;
}

// lists: { pockets, species, sets, kinds, artists, trainers, collections, facts, pairs }, each binder with its cards; pairs from pairs.js. day: the prices' day. → { of(b), front() }
export function writer({ pockets, species, sets, kinds, artists, trainers, collections, facts, pairs = [], day = '', domain = '', name = '', repo = '', about: frontAbout = '' }) {
  const bySlug = l => new Map(l.map(x => [x.slug, x])), all = { set: bySlug(sets), kind: bySlug(kinds), artist: bySlug(artists), t: bySlug(trainers), c: bySlug(collections) }, who = new Map(species.map(s => [s.id, s])), slugs = new Map(species.map(s => [s.slug, s])), pair = bySlug(pairs), pairsIn = Map.groupBy(pairs, p => p.set.slug), pairsOfKind = Map.groupBy(pairs, p => p.kind.slug);
  const mine = new Map(); for (const c of pockets) for (const id of c.sp) mine.has(id) ? mine.get(id).push(c) : mine.set(id, [c]);
  const home = new Map(); for (const s of [...sets].sort((a, b) => !!a.mixed - !!b.mixed)) for (const g of s.groups) if (!home.has(g)) home.set(g, s);
  const trainersOf = new Map(); for (const t of trainers) for (const c of t.cards) trainersOf.set(c.pid, [...trainersOf.get(c.pid) ?? [], `t=${t.slug}`]); const artistSlug = new Map(artists.map(a => [a.name, a.slug])), drewIt = c => artistsOf(facts[c.gid]?.[c.pid]?.artist).map(({ name, slug }) => ({ name, slug: artistSlug.get(name) ?? (all.artist.has(slug) ? slug : null) }));
  // One line for each card with all its versions, in the order of the binder.
  const lines = cards => { const m = new Map(); for (const c of cards) m.has(c.grp) ? m.get(c.grp).push(c) : m.set(c.grp, [c]); return [...m.values()]; };
  // Where its name leads to: its Pokémon, or the Trainer card it is.
  const keyOf = (c, page) => (c.sp.length ? c.sp.filter(id => who.has(id)).map(id => `p=${who.get(id).slug}`) : trainersOf.get(c.pid) ?? []).find(k => k !== page), named = (c, page) => { const key = keyOf(c, page), called = nameOf(c), no = c.pn ?? c.no ?? ''; return `${key ? link(key, called) : `<b>${text(called)}</b>`}${no ? ` ${text(no)}` : ''}`; };
  const costs = l => { const p = l.filter(x => x.price != null && !x.odd).map(x => x.price), low = Math.min(...p), high = Math.max(...p); return !p.length ? '' : `${usd(low)}${high > low ? `–${usd(high)}` : ''}`; };
  const picture = l => { const c = l[0], p = l.find(x => x.img); return p ? `<img crossorigin="anonymous" loading="lazy" width="245" height="337" src="${text(address(p.img))}" alt="${text([nameOf(c), c.pn ?? c.no, c.set].filter(Boolean).join(', '))}">` : ''; };
  // page: the binder it stands in, which it doesn't link to.
  function row(l, page, inSet) {
    const c = l[0], set = home.get(c.gid), price = costs(l), art = drewIt(c).filter(a => `artist=${a.slug}` !== page), kinds = [...new Set(l.map(x => (x.variant || '').replace('Reverse Holo', 'Reverse holo')).filter(Boolean))];
    return `<li>${named(c, page)}${inSet || !set ? '' : `, ${link(`set=${set.slug}`, c.set)}`}${c.type ? `, ${text(c.type)}` : ''}${kinds.length ? `: ${text(kinds.join(', '))}` : ''}${price ? `. ${price}` : ''}${art.length ? `. ${page.startsWith('artist=') ? 'With' : 'Art:'} ${list(art.map(a => a.slug ? link(`artist=${a.slug}`, a.name) : text(a.name)))}` : ''}</li>`;
  }
  // Many cards at once: with their pictures, or a line for each, or in a row. way: 2, 1, 0.
  const wall = (l, page, way) => way === 2 ? `<ol class="cards" style="--n:${l.length}">${l.map(x => { const p = costs(x); return `<li>${picture(x)}${named(x[0], page)}${p ? ` <i>${p}</i>` : ''}</li>`; }).join('')}</ol>` : way ? `<ol class="part" style="--n:${l.length}">${l.map(x => { const p = costs(x); return `<li>${named(x[0], page)}${p ? ` ${p}` : ''}</li>`; }).join('')}</ol>` : `<p class="named">${l.map(x => text(`${nameOf(x[0])} ${x[0].pn ?? x[0].no ?? ''}`.trim())).join(', ')}</p>`;
  // A kind of card, set by set, the newest first and the lists that grew over years last.
  function bySets(ones, slug) {
    const m = new Map(); for (const l of ones) { const s = home.get(l[0].gid); m.has(s) ? m.get(s).push(l) : m.set(s, [l]); } const way = ones.length <= SHOWN ? 2 : +(ones.length <= LINED);
    return [...m].sort(([a], [b]) => !!a?.mixed - !!b?.mixed || (b?.d ?? 0) - (a?.d ?? 0)).map(([s, l]) => `<section><h2>${s ? link(pair.has(`${slug}/${s.slug}`) ? `kind=${slug}/${s.slug}` : `set=${s.slug}`, s.name) : 'Others'} <small>${many(l.length, 'card')}${s && !s.mixed ? `, ${when(s.d)}` : ''}</small></h2>${wall(l, `kind=${slug}`, way)}</section>`).join('');
  }
  const span = cards => { const s = [...cards].sort((a, b) => a.d - b.d); return [s[0], s.at(-1)]; }, most = l => { const n = new Map(); for (const x of l) if (x) n.set(x, (n.get(x) ?? 0) + 1); const s = [...n].sort((a, b) => b[1] - a[1]); return { n: n.size, top: s[0]?.[1] >= 3 && s[0][1] > (s[1]?.[1] ?? 0) ? s[0] : null }; };
  const from = (a, z) => a.d === z.d && a.set === z.set ? `from ${a.set} (${when(a.d)})` : Math.floor(a.d / 100) === Math.floor(z.d / 100) ? `from ${Math.floor(a.d / 100)}` : `from ${Math.floor(a.d / 100)} to ${Math.floor(z.d / 100)}`;
  const order = sets.filter(s => !s.mixed), cost = b => b.total ? ` One of each costs ${usd(b.total)} together at today’s prices${b.lack ? `, without the ${b.lack === 1 ? 'one that has' : `${b.lack.toLocaleString('en-US')} that have`} no price yet` : ''}${b.all > b.total ? `, every version ${usd(b.all)}` : ''}.` : '';

  function of(b) {
    if (b.key.startsWith('kind=') && b.key.includes('/')) return ofPair(b);
    const at = b.key.indexOf('='), what = b.key.slice(0, at), slug = b.key.slice(at + 1), x = what === 'p' ? slugs.get(slug) : all[what].get(slug), cards = shownIn(slug, what === 'p' ? mine.get(x.id) ?? [] : x.cards), t = what === 'set' && x.cards.length ? tally(x) : null, year = d => Math.floor(d / 100), title = t?.master ? `${b.name} card list and master set` : tabTitle(b.key, b.name, cards.length ? { n: b.cards, first: year(Math.min(...cards.map(c => c.d))), last: year(Math.max(...cards.map(c => c.d))) } : {}), n = many(b.cards, 'card'), v = b.versions > b.cards ? ` in ${many(b.versions, 'version')}` : '';
    if (!cards.length) return { title, about: `${many(b.cards, 'Pokémon card')} on binder pages, with today’s prices.`, html: '', ld: '' };
    const ones = lines(cards), [a, z] = span(cards), few = ones.length <= 4 ? `: ${list(ones.map(l => `${nameOf(l[0])}${l[0].no ? ` ${l[0].no}` : ''}`))}` : '', arts = most(ones.flatMap(l => drewIt(l[0]).map(a => a.name))), inSets = new Set(cards.map(c => home.get(c.gid)?.slug)).size, facts1 = [], more = [], ends = b.cards > 1 && !a.about && !z.about && a.d !== z.d && a.set && z.set ? `The first came out in ${a.set} (${when(a.d)}), the newest in ${z.set} (${when(z.d)}).` : '';
    if (what === 'set') {
      const num = x.mixed ? null : numbering(cards), i = order.indexOf(x), soon = x.soon;
      facts1.push(x.mixed ? `${b.name} has ${n}${v}, ${from(a, z)}.` : `${b.name} ${soon ? 'comes' : 'came'} out in ${when(x.d)}. It has ${n}${v}${num?.more ? `: ${num.own} with the set’s own numbers and ${num.more} above them` : ''}.`, masterSays(t)); if (arts.n > 1) facts1.push(`${arts.n} artists drew them${arts.top ? `, most often ${arts.top[0]} (${arts.top[1]})` : ''}.`);
      if (i > 0) more.push(`The set before: ${link(`set=${order[i - 1].slug}`, order[i - 1].name)}`); if (i >= 0 && order[i + 1]) more.push(`The set after: ${link(`set=${order[i + 1].slug}`, order[i + 1].name)}`);
      if (pairsIn.has(slug)) more.push(`By kind: ${pairsIn.get(slug).map(p => `${link(`kind=${p.slug}`, p.kind.name)}`).join(', ')}`); if (!x.mixed && !x.soon && x.cards.length > 1) more.push(`<a href="checklist/${slug}">Checklist to print</a>`);
    } else if (what === 'artist') { const drew = most(ones.map(l => who.get(l[0].sp[0])?.name)); facts1.push(`${b.name} drew the art of ${b.cards === 1 ? 'one English Pokémon card' : `${b.cards.toLocaleString('en-US')} English Pokémon cards`}${v}, ${from(a, z)}.`); if (drew.top) facts1.push(`The Pokémon on most of them: ${drew.top[0]}, ${drew.top[1]} times.`); }
    else {
      const things = what === 'p' || what === 't' ? `English ${b.name} card` : 'English Pokémon card'; if (b.about) facts1.push(b.about.replace(/([^.!?])$/, '$1.'));
      facts1.push(`${b.cards === 1 ? `There is one ${things}` : `There are ${b.cards.toLocaleString('en-US')} ${things}s`}${what === 'kind' ? ` of this kind` : ''}${v}${inSets > 1 ? ` in ${inSets} sets` : ''}, ${from(a, z)}.`); if ((what === 'p' || what === 't') && ends) facts1.push(ends); if (what === 'p' && arts.n > 1) facts1.push(`${arts.n} artists drew them${arts.top ? `, most often ${arts.top[0]} (${arts.top[1]})` : ''}.`);
      if (what === 'p') { const kin = species.filter(s => s.line === x.line && s.id !== x.id && mine.has(s.id)); if (kin.length) more.push(`The same family: ${kin.map(s => link(`p=${s.slug}`, s.name)).join(', ')}`); }
    }
    // For the results page of a search engine and for messengers: what this one is, in one breath.
    const end = ' Turn the pages, tick what you have, print a checklist.', whole = { set: t?.editions.length ? `${b.name} (${when(x.d)}): ${n} in ${t.editions.length} printings, ${t.versions.toLocaleString('en-US')} with ${list(t.editions.map(e => e[0]))} together` : x.mixed ? `All ${n} of ${b.name}${v}, ${from(a, z)}` : `All ${n} of ${b.name} (${when(x.d)})${v}`, p: b.cards === 1 ? `The one English ${b.name} card${v}, ${from(a, z)}` : `All ${b.cards.toLocaleString('en-US')} English ${b.name} cards${v}, ${from(a, z)}`, t: b.cards === 1 ? `The one English ${b.name} card${v}, ${from(a, z)}` : `All ${b.cards.toLocaleString('en-US')} English ${b.name} cards${v}, ${from(a, z)}`, artist: `${b.cards === 1 ? 'The one English Pokémon card' : `All ${b.cards.toLocaleString('en-US')} English Pokémon cards`} with art by ${b.name}${v}, ${from(a, z)}`, kind: `${b.name}: all ${b.cards.toLocaleString('en-US')} English Pokémon cards of this kind${v}, ${from(a, z)}`, c: `${(b.about ?? b.name).replace(/([^.!?])$/, '$1.')} ${n}${v}, ${from(a, z)}` }[what], prices = ', with today’s prices.', said = b.about?.match(/^.+?[.!?](?= )/)?.[0];
    // The longest that fits.
    const known = (what === 'p' || what === 't') && ends && b.cards > 1 ? `There are ${b.cards.toLocaleString('en-US')} English ${b.name} cards${b.versions > b.cards ? `, or ${b.versions.toLocaleString('en-US')} with every version` : ''}. ${ends}` : '', master = t?.master ? `The ${b.name} master set has ${t.master.toLocaleString('en-US')} cards` : '';
    const about = [known && `${known} With pictures and today’s prices.`, known && `${known} With today’s prices.`, master && `${master}: ${list([many(t.base, 'card'), ...partsOf(t, true)])}. With pictures, today’s prices and a checklist to print.`, master && `${master}: ${list([many(t.base, 'card'), ...partsOf(t, true)])}. With today’s prices.`, master && `${master}. With pictures, today’s prices and a checklist to print.`, `${whole}${few}${prices}${end}`, `${whole}${few}${prices}`, `${whole}${prices}${end}`, `${whole}${prices}`, what === 'c' && said && `${said} ${n}${v}, ${from(a, z)}${prices}`, `${b.name}: ${n}${v}, ${from(a, z)}${prices}`].filter(Boolean).find((s, i, l) => s.length <= FITS || i === l.length - 1);
    const inSet = what === 'set' && !x.mixed, shown = ones.slice(0, ROWS), here = domain && `https://${domain}/${pathOf(b.key)}`;
    const html = `<article class="written"><h1>${text(title)}</h1><p>${text(facts1.filter(Boolean).join(' '))}${text(cost(b))}</p>${more.length ? `<p>${more.join('. ')}.</p>` : ''}${what === 'kind' && ones.length > 1 ? `<h2 class="all">All ${many(ones.length, 'card')}, set by set</h2>${bySets(ones, slug)}` : `<h2>${shown.length < ones.length ? `The first ${shown.length} of ${many(ones.length, 'card')}` : ones.length === 1 ? 'The card' : `All ${many(ones.length, 'card')}`}</h2><p class="pics">${shown.slice(0, PICTURES).map(picture).join('')}</p><ol>${shown.map(l => row(l, b.key, inSet)).join('')}</ol>`}${foot}`;
    return { title, about, html, ld: linked({ here, title, about, trail: [b.name] }) };
  }
  // What machines read: the page, and where it is in the site. trail: [name, key] of what's above it, and its own name last.
  const linked = ({ here, title, about, trail }) => !here ? '' : json({ '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', '@id': here, url: here, name: title, description: about, inLanguage: 'en', isPartOf: { '@type': 'WebSite', name, url: `https://${domain}/` } }, { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name, item: `https://${domain}/` }, ...trail.map((x, i) => ({ '@type': 'ListItem', position: i + 2, ...(Array.isArray(x) ? { name: x[0], item: `https://${domain}/${pathOf(x[1])}` } : { name: x }) }))] }] });
  const foot = `<p>${day ? `Prices: TCGplayer’s market prices of ${text(day)}. ` : ''}<a href="./">All binders</a></p></article>`;
  // One kind of card in one set (pairs.js).
  function ofPair(b) {
    const { kind, set, cards: all } = pair.get(b.key.slice(5)), cards = open(all), ones = lines(cards), title = tabTitle(b.key, b.name, { n: b.cards }), here = domain && `https://${domain}/${pathOf(b.key)}`, whole = lines(open(set.cards)).length, arts = most(ones.flatMap(l => drewIt(l[0]).map(a => a.name))), l = pairsOfKind.get(kind.slug), i = l.findIndex(p => p.set === set), more = [`The whole set: ${link(`set=${set.slug}`, set.name)}`, `Every set: ${link(`kind=${kind.slug}`, kind.name)}`];
    if (l[i - 1]) more.push(`The set before: ${link(`kind=${l[i - 1].slug}`, l[i - 1].name)}`); if (l[i + 1]) more.push(`The set after: ${link(`kind=${l[i + 1].slug}`, l[i + 1].name)}`); const others = pairsIn.get(set.slug).filter(p => p.kind !== kind); if (others.length) more.push(`More of this set: ${others.map(p => link(`kind=${p.slug}`, p.kind.name)).join(', ')}`);
    const top = ones.map(l => [l[0], Math.max(...l.filter(c => c.price != null && !c.odd).map(c => c.price), 0)]).filter(x => x[1]).sort((x, y) => y[1] - x[1]).slice(0, 3), called = c => `${nameOf(c)}${c.no ? ` ${c.no}` : ''}`, best = top.length === 3 ? top : [];
    const facts1 = [`${set.name} came out in ${when(set.d)}. ${ones.length.toLocaleString('en-US')} of its ${whole.toLocaleString('en-US')} cards are of this kind${b.versions > b.cards ? `, in ${many(b.versions, 'version')}` : ''}.`, arts.n > 1 && `${arts.n} artists drew them${arts.top ? `, most often ${arts.top[0]} (${arts.top[1]})` : ''}.`, best.length && `The most expensive: ${list(best.map(([c, p]) => `${called(c)} (${usd(p)})`))}.`].filter(Boolean);
    const said = `${b.name}: all ${many(b.cards, 'card')} with pictures and today’s prices`, about = [best.length && `${said}. The most expensive are ${list(best.map(x => called(x[0])))}.`, best.length && `${said}. The most expensive is ${called(best[0][0])}.`, `${said}.`].filter(Boolean).find((s, i, l) => s.length <= FITS || i === l.length - 1);
    const html = `<article class="written"><h1>${text(title)}</h1><p>${text(facts1.join(' '))}${text(cost(b))}</p><p>${more.join('. ')}.</p><h2>All ${many(ones.length, 'card')}</h2>${wall(ones, b.key, 2)}${foot}`;
    return { title, about, html, ld: linked({ here, title, about, trail: [[kind.name, `kind=${kind.slug}`], b.name] }) };
  }
  // The front page: what this is, and a way to every set, kind of card and theme. From a set it goes on to every Pokémon, Trainer card and artist.
  function front() {
    const cards = new Set(pockets.map(p => p.grp)).size, group = (title, what, l) => l.length ? `<h2>${title}</h2><p>${l.map(x => link(`${what}=${x.slug}`, x.name)).join(', ')}</p>` : '';
    const html = `<article class="written"><h1>${text(name)}: Flip through every English Pokémon card</h1><p>${text(`${many(cards, 'card')} in ${many(pockets.length, 'version')}, in binders by Pokémon, set, Trainer card, artist and kind of card, with today’s prices. Mark the ones you have and see what’s missing.`)}</p>${group('Sets, newest first', 'set', [...sets].reverse())}${group('Kinds of card', 'kind', kinds)}${group('Themes', 'c', collections)}<p class="ways"><a href="sets">Every set by year</a> <a href="wall">Every Pokémon on one wall</a> <a href="foils">The foil room</a> <a href="compare">Compare binders</a> <a href="about">About</a> <a href="privacy">Privacy</a></p></article>`;
    return { html, ld: domain ? json({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', '@id': `https://${domain}/#site`, name, alternateName: [...new Set([name[0] + name.slice(1).toLowerCase(), domain])].filter(n => n !== name), url: `https://${domain}/`, description: frontAbout, inLanguage: 'en', publisher: { '@id': `https://${domain}/#name` } }, { '@type': 'Organization', '@id': `https://${domain}/#name`, name, url: `https://${domain}/`, logo: `https://${domain}/web/icons/icon-512.png`, ...(repo && { sameAs: [`https://github.com/${repo}`] }) }] }) : '' };
  }
  return { of, front };
}
const json = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
