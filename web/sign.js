// The site's logo with its address beside it, for every picture and video people take away: the logo from its own file (icons/icon.svg) and the letters of the name in the head of every page (.crest and .brand in app/app.css). Nothing else draws either of them (test/sign.test.js).
import { getFile } from './get.js';

// As in the head of the pages. In parts of the letters' size: how large the logo is, how far it stands from the letters, how far it reaches below their line. edge: the empty edge at both sides of the logo's file, in parts of its size.
export const LOOK = { weight: 680, stretch: 118, logo: 1.5, gap: .45, low: .42, edge: .085 };
// A canvas has only words for the width of letters, none of them is 118%, and browsers don't agree on them. So the letters are a font of their own here: the same file, fixed at the weight and the width above. Without it, the nearest there is.
const OWN = 'Site address', font = size => `${LOOK.weight} semi-expanded ${size}px '${OWN}',Anybody,'Arial Black',sans-serif`;
const letters = async () => { const f = new FontFace(OWN, `url(${new URL('./fonts/anybody-latin.woff2', import.meta.url)})`, { weight: String(LOOK.weight), stretch: `${LOOK.stretch}%` }); document.fonts.add(await f.load()); };
// Firefox draws an SVG on a canvas only when it has a size.
const drawing = async svg => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg width="400" height="400" ')); await i.decode(); return i; };

// Whatever didn't come is asked for again the next time.
const once = make => { let p; return () => p ??= make().catch(e => { p = null; console.warn('The logo:', e?.message ?? e); return null; }); };
// The logo as a picture, or null.
export const logo = once(async () => drawing(await getFile(new URL('./icons/icon.svg', import.meta.url), r => r.text())));
const ready = once(async () => { await letters(); return true; });

// Where the site is, as people type it.
export function siteAddress() { const said = document.querySelector('meta[name=domain]')?.content; return said || new URL(document.querySelector('link[rel=canonical]')?.href || location.href).hostname.replace(/^www\./, ''); }

// → { logo, site } for the two below. No picture waits longer than this for it: without the logo it has the address alone.
export async function loadSign(ms = 4000) { const late = new Promise(r => setTimeout(r, ms, null)), [mark] = await Promise.all([Promise.race([logo(), late]), Promise.race([ready(), late])]); return { logo: mark, site: siteAddress() }; }

const parts = (g, s, size) => { g.font = font(size); const words = g.measureText(s.site).width, mark = s.logo ? size * LOOK.logo : 0, edge = mark * LOOK.edge, at = s.logo ? mark - edge + size * LOOK.gap : 0; return { mark, edge, at, wide: at + words }; };
// How wide it is with letters of this size.
export const wideOf = (g, s, size) => { g.save(); const { wide } = parts(g, s, size); g.restore(); return wide; };
// Draws it. y: the line the letters stand on. x: its left edge, or its middle or right one (align).
export function drawSign(g, s, x, y, size, align = 'left') {
  g.save(); const { mark, edge, at, wide } = parts(g, s, size), left = x - (align === 'center' ? wide / 2 : align === 'right' ? wide : 0);
  if (s.logo) g.drawImage(s.logo, left - edge, y + size * LOOK.low - mark, mark, mark);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(s.site, left + at, y); g.restore(); return wide;
}
