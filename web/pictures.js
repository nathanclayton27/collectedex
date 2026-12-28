// Card pictures come from TCGdex, pokemontcg.io and Scrydex. TCGdex addresses are kept without the size on the end.
import { GALLERY, NONE, SETS } from './second.js';

// The same picture at Scrydex, for when TCGdex is slow or away. Both addresses of a pair know each other.
const TCGDEX = 'https://assets.tcgdex.net/', twins = new Map(), bare = src => src?.startsWith(TCGDEX) && !/\.\w{3,4}$/.test(src);
export const other = url => twins.get(url) ?? null;
// A picture in the page that's missing at one is asked for at the other. (The build uses this file too, without a page.)
globalThis.document?.addEventListener?.('error', e => { const i = e.target; if (i.tagName !== 'IMG' || i.dataset.again) return; const twin = other(i.src); if (!twin) return; i.dataset.again = '1'; e.stopImmediatePropagation(); i.src = twin; }, true);
function pair(src, size, theirs, swap) {
  const own = `${src}/${size}.webp`, at = src.lastIndexOf('/'), set = src.slice(TCGDEX.length, at), n = src.slice(at + 1), code = /^[A-Z]/.test(n) && GALLERY[set] || SETS[set];
  if (!code || NONE[set]?.split(' ').includes(n)) return own;
  const twin = `https://images.scrydex.com/pokemon/${code}-${n.replace(/^0+(?=\d)/, '')}/${theirs}`;
  twins.set(own, twin); twins.set(twin, own);
  return swap ? twin : own;
}
// As TCGdex has it; the build asks whether it's there.
export const own = src => bare(src) ? `${src}/low.webp` : src;
export const address = src => bare(src) ? pair(src, 'low', 'small', false) : src;

// With what this version has on it and the scan doesn't (stamps.js). It's behind the #, so the host is asked for the plain scan.
export function marked(url, st) {
  if (!url || !st) return url; const all = u => `${u}#v=${st}`, twin = twins.get(url);
  if (twin) { twins.set(all(url), all(twin)); twins.set(all(twin), all(url)); } return all(url);
}

// The big version, for the opened card. pokemontcg.io lacks three of them, which Scrydex has.
const LACKING = /^https:\/\/images\.pokemontcg\.io\/xyp\/(XY39|XY46|XY68)\.png$/;

export function large(src) {
  if (!src) return src;
  if (src.startsWith(TCGDEX)) return bare(src) ? pair(src, 'high', 'large') : src.replace(/\/low\.webp$/, '/high.webp');
  if (src.startsWith('https://images.scrydex.com/')) return src.replace(/\/small$/, '/large');
  const lacking = src.match(LACKING);
  return lacking ? `https://images.scrydex.com/pokemon/xyp-${lacking[1]}/large` : src.replace(/(?<!_hires)\.png$/, '_hires.png');
}
