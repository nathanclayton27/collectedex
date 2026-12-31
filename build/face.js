// Flipbook: one face through all its cards (web/faceone.html → face/gengar.html), and the page that lists every Pokémon that has one (web/face.html). The cards lie on each other so that the eyes are always in the same place.
// Where the eyes are stands in site/eyes.json: { "gengar": { "106521": [363, 282, 449, 287], … } }. A card's product number, then its left eye x, y and its right eye x, y as one sees them, in thousandths of the card. Set by hand and looked at, card by card.
// 0: this card can't be used (no eye to be seen, from behind, several of them). Another product number: the same picture, whose eyes are there.
// A Pokémon that's almost always drawn from the side has its eye and its snout there instead: "pins": "eye-snout", "looks": "left" (or "right"), and "slope": by how many degrees the eye lies higher when the card stands upright.
import { address, large } from '../web/pictures.js';
import { HIGH, LEAST, pinned } from '../web/faceplan.js';
import { packProducts, pathOf } from '../web/share.js';
import { plainPicture } from './doors.js';
import { artistsOf } from './shelves.js';
import { withSite } from './width.js';
import { nameOf } from './written.js';

const text = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), year = d => Math.floor(d / 100), place = no => parseInt(String(no ?? '').replace(/^\D+/, '')) || 0, n2 = x => +x.toFixed(2), called = c => nameOf(c).replaceAll("'", '’');
const stamped = c => (c.st ?? '').split(';').some(s => s && !/^(heal|logo|print),/.test(s)); // something's drawn onto its picture that the plain card doesn't have
// A side view on which only one eye is seen has a fifth number. Its other point is where the second eye would come out if the head turned a little towards us, at the distance that makes the head as large as on the other cards; it may lie outside the card. The number: 0, or for a Pokémon with pins that looks the other way (or straight at us) how much the line between the points leans on this card.
const on = (x, y) => x >= 0 && x <= 1000 && y >= 0 && y <= 1000, usable = e => Array.isArray(e) && (e.length === 4 ? on(e[0], e[1]) && on(e[2], e[3]) : e.length === 5 && Math.abs(e[4]) < 60 && (on(e[0], e[1]) || on(e[2], e[3])) && e.every(x => x >= -400 && x <= 1400)) && e.every(Number.isFinite) && e[0] < e[2];
// Two kinds of card stay out although their eyes are known: one that would have to turn by more than TILT degrees lies almost on its side, and one with its eyes closer together than SMALL (thousandths of the card's width) would only be a blur.
export const TILT = 60, SMALL = 36, clear = e => { const p = pinned(e, 0, 0, SMALL / 1000 * Math.cos((e[4] ?? 0) * Math.PI / 180)); return Math.abs(p.turn) <= TILT * Math.PI / 180 && p.w <= 1; };

const leaning = (e, lean) => lean && e.length < 5 ? [...e, lean] : e;

// → [{ slug, id, name, from, to, cards: [{ c, e, pids }] }], the cards by date. side: one eye seen. c: the version whose picture it takes; pids: every product with that picture. least: fewer cards than that and there's none.
// odd: what's in the file and can't be right, for the build's log.
// left: cards of these Pokémon that aren't in the file yet, for the log too.
export function facesOf({ eyes, pockets, species, least = LEAST }) {
  const by = Map.groupBy(pockets, c => +c.pid), bySlug = new Map(species.map(s => [s.slug, s])), out = [], odd = [], left = [];
  for (const [slug, { pins, looks, slope = 0, ...all }] of Object.entries(eyes)) {
    const lean = slope && (looks === 'left' ? -slope : slope);
    const s = bySlug.get(slug); if (!s) { odd.push(`${slug}: no such Pokémon`); continue; } const same = Map.groupBy(Object.entries(all).filter(([, e]) => typeof e === 'number' && e), ([, to]) => to), cards = [];
    for (const [to, l] of same) if (!Array.isArray(all[to])) odd.push(`${slug}: ${l.map(x => x[0]).join(', ')} point to ${to}, which has no eyes`);
    for (const [pid, e] of Object.entries(all)) {
      if (!Array.isArray(e)) continue; const l = by.get(+pid), own = l?.filter(x => x.img && !x.soon).sort((a, b) => a.vo - b.vo) ?? [], twins = (same.get(+pid) ?? []).flatMap(([p]) => by.get(+p) ?? []).filter(x => x.img && x.img === own[0]?.img && !x.soon).sort((a, b) => a.d - b.d || a.pid - b.pid || a.vo - b.vo);
      const c = own.find(x => !stamped(x)) ?? twins.find(x => !stamped(x)) ?? own[0]; // rather the card as it was in the packs than the one with a stamp on it
      if (!usable(e)) odd.push(`${slug} ${pid}: eyes ${e}`); else if (!l) odd.push(`${slug} ${pid}: no such card`); else if (!l[0].sp.includes(s.id)) odd.push(`${slug} ${pid}: that’s ${l[0].name}`); else if (c && clear(leaning(e, lean))) cards.push({ c, e: leaning(e, lean), side: e.length > 4 || undefined, pids: [+pid, ...(same.get(+pid) ?? []).map(([p]) => +p)] });
    }
    cards.sort((a, b) => a.c.d - b.c.d || parseInt(a.c.grp) - parseInt(b.c.grp) || place(a.c.no) - place(b.c.no) || a.c.pid - b.c.pid); if (cards.length < least) continue; out.push({ slug, id: s.id, name: s.name, from: year(cards[0].c.d), to: year(cards.at(-1).c.d), cards, side: !!pins || undefined });
    const fresh = new Set(pockets.filter(c => c.img && !c.soon && c.sp.includes(s.id) && !(c.pid in all)).map(c => c.pid)); if (fresh.size) left.push(`${s.name} ${[...fresh].slice(0, 12).join(', ')}${fresh.size > 12 ? ` and ${fresh.size - 12} more` : ''}`);
  }
  return { faces: out.sort((a, b) => a.id - b.id), odd, left };
}

// What the page reads, face/gengar: each card with its picture and its eyes.
export const faceFile = (f, facts) => ({ slug: f.slug, name: f.name, cards: f.cards.map(({ c, e, pids }) => ({ id: c.id, name: called(c), no: c.no ?? '', set: c.set, y: year(c.d), by: artistsOf(facts[c.gid]?.[c.pid]?.artist).map(a => a.name).join(' and ') || undefined, img: c.img, st: c.st, e, also: pids.length > 1 ? pids.slice(1) : undefined })) });
// The same cards as the binders have them, for the foil on one that's opened. It's asked for then.
export const faceCards = f => f.cards.map(x => x.c);
// And for Profile: which products are in each of them, to say whose face someone has often enough.
export const faceIndex = faces => faces.map(f => [f.slug, f.name, f.from, packProducts(f.cards.flatMap(x => x.pids))]);

// ── the pages ──
export const FACE = { title: '<!--title-->', about: '<!--about-->', address: '<!--address-->', body: '<!--cards-->', slug: '<!--slug-->', name: '<!--name-->', head: '<!--head-->' };
export const faceTitle = f => `${f.name} flipbook`;
const cardAt = (f, c) => `${pathOf(`p=${f.slug}`)}?card=${text(c.id)}`;
// sets, artists: to link to them. page: web/faceone.html, filled in but for these.
export function* facePages({ faces, facts, sets, artists, page, domain, name }) {
  const home = new Map(); for (const s of [...sets].sort((a, b) => !!a.mixed - !!b.mixed)) for (const g of s.groups) if (!home.has(g)) home.set(g, s); const known = new Set(artists.map(a => a.slug));
  for (const f of faces) {
    const title = `${faceTitle(f)}: ${f.cards.length} cards since ${f.from}`, here = domain && `https://${domain}/face/${f.slug}`, n = f.cards.length, about = `${n} ${f.name} cards from ${f.from} to ${f.to} on top of each other, with the ${f.side ? 'eye' : 'eyes'} always in the same place. Pull along the years, or let it run.`, first = f.cards[0].c;
    const row = ({ c }) => { const set = home.get(c.gid), by = artistsOf(facts[c.gid]?.[c.pid]?.artist); return `<li><a href="${cardAt(f, c)}">${text(called(c))}${c.no ? ` ${text(c.no)}` : ''}</a>, ${set ? `<a href="${pathOf(`set=${set.slug}`)}">${text(c.set)}</a>` : text(c.set)}${by.length ? `. Art: ${by.map(a => known.has(a.slug) ? `<a href="${pathOf(`artist=${a.slug}`)}">${text(a.name)}</a>` : text(a.name)).join(' and ')}` : ''}</li>`; };
    const others = faces.filter(x => x !== f), html = `<h2>All ${n} cards</h2>\n<div class="f-years">${[...Map.groupBy(f.cards, x => year(x.c.d))].map(([y, l]) => `<section><h3>${y}</h3><ol>${l.map(row).join('')}</ol></section>`).join('')}</div>\n<p><a href="${pathOf(`p=${f.slug}`)}">The ${text(f.name)} binder</a></p>${others.length ? `\n<h2>Other flipbooks</h2>\n<p class="f-more">${others.map(x => `<a href="face/${x.slug}">${text(x.name)}</a>`).join(' ')}</p>` : ''}`;
    const ld = here ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', '@id': here, url: here, name: title, description: about, inLanguage: 'en', isPartOf: { '@type': 'WebSite', name, url: `https://${domain}/` } }, { '@type': 'BreadcrumbList', itemListElement: [[name, `https://${domain}/`], ['Flipbooks', `https://${domain}/face`], [f.name]].map(([k, item], i) => ({ '@type': 'ListItem', position: i + 1, name: k, item })) }] }).replace(/</g, '\\u003c')}</script>` : '';
    const slots = {
      [FACE.title]: text(withSite(title, name)), [FACE.about]: text(about), [FACE.body]: html, [FACE.slug]: f.slug, [FACE.name]: text(faceTitle(f)),
      [FACE.address]: here ? `<link rel="canonical" href="${here}">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="${text(name)}">\n<meta property="og:title" content="${text(title)}">\n<meta property="og:description" content="${text(about)}">\n<meta property="og:url" content="${here}">\n<meta property="og:image" content="${text(plainPicture(address(first.img)))}">\n<meta property="og:image:alt" content="${text(`${called(first)}, ${first.set}`)}">\n<meta name="twitter:card" content="summary">\n${ld}` : '',
      [FACE.head]: `<link rel="preload" as="fetch" crossorigin href="data/face/${f.slug}.json">\n<link rel="preload" as="image" crossorigin="anonymous" fetchpriority="high" href="${text(address(first.img).split('#')[0])}">`,
    };
    yield [`face/${f.slug}.html`, Object.entries(slots).reduce((p, [slot, value]) => p.replaceAll(slot, () => value), page)];
  }
}
// Every Pokémon that has one, by its number. In each tile the eyes are in the same place too. The card: the one that shows the face largest, so its small picture is enough for most screens, but it has to fill at least three of the tile's corners. → the HTML inside the page's <main>
export const EYES = { x: .5, y: .44, apart: .3 }, TALL = 1.12; // of the tile's width; and how high a tile is
export function faceTiles(faces) {
  const share = e => Math.hypot(e[2] - e[0], (e[3] - e[1]) * HIGH), at = e => pinned(e, EYES.x, EYES.y * TALL, EYES.apart), on = (p, X, Y) => { const c = Math.cos(p.turn), s = Math.sin(p.turn), x = ((X - p.x) * c + (Y - p.y) * s) / p.w, y = ((Y - p.y) * c - (X - p.x) * s) / p.w; return x >= 0 && x <= 1 && y >= 0 && y <= HIGH; };
  const fills = e => Math.min(3, [[0, 0], [1, 0], [0, TALL], [1, TALL]].filter(([x, y]) => on(at(e), x, y)).length), tile = f => {
    const both = f.cards.filter(x => !x.side), { c, e } = (both.length ? both : f.cards).reduce((a, b) => (fills(b.e) - fills(a.e) || share(b.e) - share(a.e)) > 0 ? b : a), p = at(e), small = text(address(c.img)), big = text(large(c.img)), wide = small.includes('/low.') ? 245 : 0;
    return `<li><a href="face/${f.slug}"><span class="f-tile"><img crossorigin="anonymous" loading="lazy" decoding="async" src="${small}"${wide ? ` srcset="${small} ${wide}w, ${big} 600w" sizes="(max-width:559px) ${Math.round(p.w * 46)}vw, ${Math.round(p.w * 290)}px"` : ''} alt="" style="width:${n2(p.w * 100)}%;left:${n2(p.x * 100)}%;top:${n2(p.y / TALL * 100)}%;rotate:${n2(p.turn * 180 / Math.PI)}deg"></span><b>${text(f.name)}</b><small>${f.cards.length} cards since ${f.from}</small></a></li>`;
  };
  return `<ul class="f-all">${faces.map(tile).join('\n')}</ul>`;
}
