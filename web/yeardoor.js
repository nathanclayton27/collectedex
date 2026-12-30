// The way to "Your year in cards" on My collection: a strip over the tiles in December and January, a button beside "Share" the rest of the year. The story (year.js) only loads when it's opened, at #year.
// Whether the strip has its place is known before anything is drawn: a line in the head of collection.html sets data-year on <html>.
import { lazy } from './get.js';
import { have, since } from './pages.js';
import { counted, LEAST, season, spread } from './yearwhen.js';

const html = document.documentElement, $ = (q, e = document) => e.querySelector(q), tile = $('[data-k=year]'), now = season(), home = () => location.pathname + location.search;
let enough = false, link = null, shown = '', from = null;
function draw() {
  const ids = now ? counted(have.list(), since(), now.year) : [], n = ids.length, on = !!now?.on && n > 0; enough = n >= LEAST;
  if (on) html.dataset.year = enough ? 'story' : 'soon'; else delete html.dataset.year;
  if (!on && enough && !link) { link = document.createElement('a'); link.className = 'big plain'; link.href = 'collection#year'; link.textContent = `Your ${now.year} in cards`; $('#acts').append(link); } if (link) link.hidden = on || !enough;
  if (!on || !tile) return; tile.href = enough ? 'collection#year' : '#numbers'; const b = `<span class="yd-foil">${now.year}</span> <span>Your year in cards</span>`, box = $('b', tile); if (box.innerHTML !== b) box.innerHTML = b; $('small', tile).textContent = enough ? '' : `Starts at ${LEAST} cards. You have ${n}`;
  // A few of the cards. They're only fetched once the page has what it needs itself.
  const some = enough ? spread(ids, innerWidth < 560 ? 5 : 13) : [], key = some.join(); if (key === shown) return; shown = key; if (!some.length) { $('.yd-cards', tile).innerHTML = ''; return; }
  const later = globalThis.requestIdleCallback ?? (f => setTimeout(f, 600)); later(() => cards(some, key).catch(e => console.warn(e)), { timeout: 2500 });
}
async function cards(ids, key) {
  const [{ fewCards }, { picture }] = await Promise.all([lazy(() => import('./app/data.js')), lazy(() => import('./app/base.js'))]), pics = (await Promise.all((await fewCards(ids)).filter(c => c.img).map(c => picture(c.img)))).filter(Boolean); if (key !== shown) return;
  const box = $('.yd-cards', tile); box.innerHTML = pics.map((p, i) => `<img crossorigin="anonymous" alt="" style="--r:${(i * 5 % 7 - 3) * 2.2}deg">`).join(''); [...box.children].forEach((x, i) => { x.src = pics[i].src; });
}

// ── opening ── With an entry in the history, so Back closes it. Someone who came right to #year has none: then closing only changes the address.
let story = null; const load = pressed => story ??= lazy(() => import('./year.js'), pressed).catch(e => { story = null; throw e; });
const leave = () => { if (history.state?.year === true) { history.back(); return; } if (history.state?.year) history.replaceState(null, '', home()); story?.then(m => m.close()); };
function show(pressed) {
  load(pressed).then(m => { if (history.state?.year) return m.open(now.year, { leave, from: from?.isConnected ? from.getBoundingClientRect() : null, done() { if (history.state?.year) leave(); (from ?? tile)?.focus?.({ preventScroll: true }); } }); }).catch(e => { console.warn(e); leave(); if (tile) $('small', tile).textContent = navigator.onLine === false ? 'There’s no internet right now' : 'That didn’t load. Please try again'; });
}
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href="collection#year"]'); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (!enough) return; from = a; if (a === tile) $('small', tile).textContent = ''; const { seek, add, ...was } = history.state ?? {}; history.pushState({ ...was, year: true }, '', '#year'); show(true);
}, true);
for (const on of ['pointerenter', 'touchstart', 'focus']) tile?.addEventListener(on, () => { if (enough) load().catch(() => {}); }, { once: true, passive: true });
addEventListener('popstate', () => { if (history.state?.year) show(); else story?.then(m => m.close(true)).catch(() => {}); });
const asked = first => { if (location.hash !== '#year' || history.state?.year) { if (first && history.state?.year) { if (enough) show(); else history.replaceState(null, '', home()); } return; } if (enough) { history.replaceState({ ...history.state, year: first ? 'here' : true }, ''); show(); } else history.replaceState(history.state, '', home()); };
draw(); asked(true); addEventListener('hashchange', () => asked(false));
let due; const again = () => { clearTimeout(due); due = setTimeout(draw, 60); }; addEventListener('kept', e => { if (/^binder-(have|since)$/.test(e.detail)) again(); }); addEventListener('storage', e => { if (e.key === 'binder-have') again(); }); addEventListener('pageshow', e => { if (e.persisted) again(); });
