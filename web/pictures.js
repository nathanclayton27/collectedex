// Card pictures come from TCGdex, pokemontcg.io and Scrydex. TCGdex addresses are kept without the size on the end.
import { GALLERY, NONE, SETS } from './second.js';
import { lazy } from './get.js';
import { alarm, LATE, lateAfter } from './late.js';

// The same picture at Scrydex, for when TCGdex is slow or away. Both addresses of a pair know each other.
const TCGDEX = 'https://assets.tcgdex.net/', twins = new Map(), bare = src => src?.startsWith(TCGDEX) && !/\.\w{3,4}$/.test(src);
export const other = url => twins.get(url) ?? null;
// A picture in the page that's missing at one is asked for at the other. (The build uses this file too, without a page.)
globalThis.document?.addEventListener?.('error', e => { const i = e.target; if (i.tagName !== 'IMG' || i.dataset.again === '1') return; const twin = other(i.src); if (!twin) return; i.dataset.again = '1'; e.stopImmediatePropagation(); i.src = twin; }, true);
// One that's late is looked for at the other as well, on every page. Late: nothing at all has come from its host for a while, and longer than this line needs for what's on its way (late.js), so a slow line doesn't load things twice. A lazy picture isn't asked for before it's near the window, so its time starts there.
if (globalThis.document?.images) {
  const heard = new Map(), since = new WeakMap(), host = url => new URL(url).host, near = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { near.unobserve(x.target); since.set(x.target, performance.now()); } }, { rootMargin: '200px', scrollMargin: '200px' });
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && e.target.src.startsWith('https:')) heard.set(host(e.target.src), performance.now()); }, true);
  setInterval(() => {
    let ms; for (const i of document.images) {
      if (i.complete || i.dataset.again || !other(i.src)) continue;
      const t = since.get(i); if (t === undefined) { since.set(i, i.loading === 'lazy' ? Infinity : performance.now()); if (i.loading === 'lazy') near.observe(i); continue; }
      const now = performance.now(); if (now - t < (ms ??= lateAfter()) || now - (heard.get(host(i.src)) ?? 0) < LATE) continue;
      i.dataset.again = 'late'; const src = i.src, twin = new Image(); twin.crossOrigin = 'anonymous'; i.addEventListener('load', () => { if (!twin.complete) { twin.onload = null; twin.src = ''; alarm(); } }, { once: true }); twin.onload = () => { if (!i.complete && i.src === src) i.src = twin.src; }; twin.src = other(src);
    }
  }, 300);
}
function pair(src, size, theirs, swap) {
  const own = `${src}/${size}.webp`, at = src.lastIndexOf('/'), set = src.slice(TCGDEX.length, at), n = src.slice(at + 1), code = /^[A-Z]/.test(n) && GALLERY[set] || SETS[set];
  if (!code || NONE[set]?.split(' ').includes(n)) return own;
  const twin = `https://images.scrydex.com/pokemon/${code}-${n.replace(/^0+(?=\d)/, '')}/${theirs}`;
  twins.set(own, twin); twins.set(twin, own);
  return swap ? twin : own;
}
// The other way round, for the ones that come from Scrydex: TCGdex's, or pokemontcg.io's for Ultra Prism, as TCGdex has that in the wrong colors (build/sources.js).
const HOMES = Object.fromEntries(Object.entries(SETS).map(([home, code]) => [code, home]));
const also = src => {
  const [, code, n, size] = src.match(/^https:\/\/images\.scrydex\.com\/pokemon\/(\w+)-(\d+)\/(small|large)$/) ?? [], home = HOMES[code], big = size === 'large';
  const twin = code === 'sm5' ? `https://images.pokemontcg.io/sm5/${n}${big ? '_hires' : ''}.png` : home && `${TCGDEX}${home}/${/\/(sv|me)\//.test(home) ? n.padStart(3, '0') : n}/${big ? 'high' : 'low'}.webp`;
  if (twin) { twins.set(src, twin); twins.set(twin, src); } return src;
};
// As TCGdex has it; the build asks whether it's there.
export const own = src => bare(src) ? `${src}/low.webp` : src;
export const address = src => src?.includes('#v=') ? kept(address, src) : bare(src) ? pair(src, 'low', 'small', false) : src && also(src);
const kept = (to, src) => { const at = src.indexOf('#v='); return marked(to(src.slice(0, at)), src.slice(at + 3)); }; // another size of a picture that has its marks already (below)

// With what this version has on it and the scan doesn't (stamps.js). It's behind the #, so the host is asked for the plain scan.
export function marked(url, st) {
  if (!url || !st || url.includes('#v=')) return url; const all = u => `${u}#v=${st}`, twin = twins.get(url);
  if (twin) { twins.set(all(url), all(twin)); twins.set(all(twin), all(url)); } return all(url);
}

// A card's small picture, as this version looks.
export const pictureOf = c => marked(address(c?.img), c?.st) || '';
// Such an address in an <img> shows the plain scan, and then what's on it is drawn, on every page.
export const dress = i => { if (i.src.includes('#v=')) lazy(() => import('./stamps.js')).then(m => m.dress(i)).catch(() => {}); };
globalThis.document?.addEventListener?.('load', e => { if (e.target.tagName === 'IMG') dress(e.target); }, true);

// What has to be drawn on the large picture of a version: a reverse holo's small print (foil.js: ink) and its stamps
export const inked = (st, area) => [area?.ink && `print,${area.ink}`, st].filter(Boolean).join(';');

// The big version, for the opened card. pokemontcg.io lacks three of them, which Scrydex has.
const LACKING = /^https:\/\/images\.pokemontcg\.io\/xyp\/(XY39|XY46|XY68)\.png$/;

export function large(src) {
  if (!src) return src; if (src.includes('#v=')) return kept(large, src);
  if (src.startsWith(TCGDEX)) return bare(src) ? pair(src, 'high', 'large') : src.replace(/\/low\.webp$/, '/high.webp');
  if (src.startsWith('https://images.scrydex.com/')) return also(src.replace(/\/small$/, '/large'));
  const lacking = src.match(LACKING);
  return lacking ? `https://images.scrydex.com/pokemon/xyp-${lacking[1]}/large` : src.replace(/(?<!_hires)\.png$/, '_hires.png');
}
