// A small page for every card worth sending to someone: c/<set>/<card>.html. Messengers read its title and picture; people go straight on to the card in its binder.
// Only with a domain, since the picture and the address have to be complete. Which cards have one is decided in web/share.js, so the app's Share button knows.
// A card that has become cheaper since loses its page; 404.html sends its visitors on.
import { address } from '../web/pictures.js';
import { hasDoor, pathOf, tabTitle } from '../web/share.js';
import { withSite } from './width.js';

const text = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 1000 ? 2 : 0 });
// JPEG or PNG, which every messenger shows.
export const plainPicture = src => src.startsWith('https://assets.tcgdex.net/') ? `${src.replace(/\/low\.webp$/, '')}/high.jpg` : src.startsWith('https://images.scrydex.com/') ? src.replace(/\/small$/, '/medium') : src;
export const cardTitle = c => { const n = c.no?.split('/')[0], name = n && c.name.endsWith(` ${n}`) ? c.name.slice(0, -n.length - 1) : c.name; return [name.replace(/ Prism Star$/, ' ◇').replace(/ Star(?= δ$|$)/, ' ★'), c.pn ?? c.no].filter(Boolean).join(' '); };

export function door(c, set, { domain, name, day }) {
  const here = `https://${domain}/c/${set.slug}/${c.id}`, there = `https://${domain}/${pathOf(`set=${set.slug}`)}?card=${c.id}`, title = `${cardTitle(c)} · ${set.name}`;
  const about = [(c.variant ?? '').replace('Reverse Holo', 'Reverse holo'), c.odd || c.saved ? '' : `${usd(c.price)} market price${day ? `, ${day}` : ''}`].filter(Boolean).join(' · ') || 'Pokémon card';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${text(title)}</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="${text(name)}"><meta property="og:title" content="${text(title)}"><meta property="og:description" content="${text(about)}"><meta property="og:image" content="${text(plainPicture(c.img))}"><meta property="og:url" content="${text(here)}"><meta name="twitter:card" content="summary">
<meta http-equiv="refresh" content="0;url=${text(there)}"><style>body{margin:0;min-height:100vh;display:grid;place-content:center;background:#090b0f;color:#fff;font:18px system-ui,sans-serif}a{color:inherit}</style></head>
<body><a href="${text(there)}">${text(title)}</a></body></html>
`;
}
export function* doors({ sets, domain, name, day }) {
  if (domain) for (const set of sets) for (const c of set.cards) if (hasDoor(c) && /^[\w-]+$/.test(c.id)) yield [`c/${set.slug}/${c.id}.html`, door(c, set, { domain, name, day })];
}

// ── a page for every binder ── set/aquapolis.html is the front page once more; the app reads in the address which binder to open. Only the head differs:
// messengers and search engines don't run the app, they read the title, the description and the picture there. The page also asks for the binder's cards at once.
// Filled in after the rest of the page is made, so 2,400 of them take a second.
export const ROOM = { file: 'room', title: '<!--title-->', about: '<!--about-->', address: '<!--address-->', preview: '<!--preview-->', data: '<!--data-->', body: '<!--body-->' };
const FOLDERS = { set: 'sets', t: 'trainers', artist: 'artists', kind: 'kinds', c: 'collections' }, many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
// Everything there is to browse, as the pages need it.
export function roomsOf({ pokemon, sets, trainers, artists, kinds, collections }) {
  const row = (what, x) => ({ key: `${what}=${x.slug}`, name: x.name, cards: x.cards, versions: x.pockets, total: x.total, all: x.all, lack: x.lack?.[0], about: x.about, picture: x.img ?? x.cover?.[0] ?? null, data: what === 'p' ? `data/lines/${x.line}.json` : x.big ? null : `data/${FOLDERS[what]}/${x.slug}.json` });
  return [['p', pokemon.filter(p => p.pockets)], ['set', sets], ['t', trainers], ['artist', artists], ['kind', kinds], ['c', collections]].flatMap(([what, list]) => list.map(x => row(what, x)));
}
// words: what written.js says about it, { title, about, html, ld }
export function room(html, b, { domain, name, words = {} }) {
  const title = words.title ?? tabTitle(b.key, b.name, { n: b.cards }), about = words.about ?? `${b.about ? `${b.about.replace(/([^.!?])$/, '$1.')} ` : ''}${many(b.cards, 'Pokémon card')} in ${many(b.versions, 'version')} on binder pages, with today’s prices.`, picture = b.picture ? plainPicture(address(b.picture)) : domain && `https://${domain}/web/icons/preview.jpg`, here = domain && `https://${domain}/${pathOf(b.key)}`;
  const filled = {
    [ROOM.title]: text(withSite(title, name)), [ROOM.body]: words.html ?? '', [ROOM.about]: text(about), [ROOM.address]: here ? `<link rel="canonical" href="${here}">` : '', [ROOM.data]: b.data ? `\n<link rel="preload" as="fetch" crossorigin href="${b.data}">` : '',
    [ROOM.preview]: ['<meta property="og:type" content="website">', `<meta property="og:site_name" content="${text(name)}">`, `<meta property="og:title" content="${text(title)}">`, `<meta property="og:description" content="${text(about)}">`, here && `<meta property="og:url" content="${here}">`, picture && `<meta property="og:image" content="${text(picture)}">`, picture && `<meta property="og:image:alt" content="${text(b.name)}">`, `<meta name="twitter:card" content="${b.picture ? 'summary' : 'summary_large_image'}">`, words.ld, here && `<meta name="domain" content="${domain}">`].filter(Boolean).join('\n'),
  };
  return Object.entries(filled).reduce((page, [slot, value]) => page.replace(slot, () => value), b.key.includes('/') ? html.replace('<base href="../">', '<base href="../../">') : html);
}
