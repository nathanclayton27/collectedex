// A small page for every card worth sending to someone: c/<set>/<card>.html. Messengers read its title and picture; people go straight on to the card in its binder.
// Only with a domain, since the picture and the address have to be complete. Which cards have one is decided in web/share.js, so the app's Share button knows.
// A card that has become cheaper since loses its page; 404.html sends its visitors on.
import { hasDoor } from '../web/share.js';

const text = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 1000 ? 2 : 0 });
// JPEG or PNG, which every messenger shows.
export const plainPicture = src => src.startsWith('https://assets.tcgdex.net/') ? `${src.replace(/\/low\.webp$/, '')}/high.jpg` : src.startsWith('https://images.scrydex.com/') ? src.replace(/\/small$/, '/medium') : src;
export const cardTitle = c => { const n = c.no?.split('/')[0], name = n && c.name.endsWith(` ${n}`) ? c.name.slice(0, -n.length - 1) : c.name; return [name.replace(/ Prism Star$/, ' ◇').replace(/ Star(?= δ$|$)/, ' ★'), c.pn ?? c.no].filter(Boolean).join(' '); };

export function door(c, set, { domain, name, day }) {
  const here = `https://${domain}/c/${set.slug}/${c.id}`, there = `https://${domain}/?set=${set.slug}&card=${c.id}`, title = `${cardTitle(c)} · ${set.name}`;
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
